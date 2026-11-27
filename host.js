// ===== host =====
const BUNDLE_ID = 'hermes-desktop-mods'
const TAG = '[hermes-desktop-mods]'

// Same key scheme as the app's own plugin storage (contrib/plugin.ts createPluginStorage),
// on the feature's ORIGINAL id, so its saved state carries over unchanged.
// Plugin keys are not shared UI preferences, so plain localStorage is exactly what the app does.
function legacyStorage(oldId) {
  const k = key => `hermes.plugin.${oldId}.${key}`
  return {
    get(key, fallback) {
      let raw = null
      try { raw = window.localStorage.getItem(k(key)) } catch { /* storage unavailable */ }
      if (raw === null) return fallback
      try { return JSON.parse(raw) } catch { return fallback }
    },
    set(key, value) { try { window.localStorage.setItem(k(key), JSON.stringify(value)) } catch { /* ignore */ } },
    remove(key) { try { window.localStorage.removeItem(k(key)) } catch { /* ignore */ } }
  }
}

function featureContext(ctx, f, track) {
  const ns = c => ({ ...c, id: `${f.id}.${c.id}` })
  const tracked = fn => (...args) => track(fn(...args))
  return {
    ...ctx,
    source: ctx.source,
    storage: legacyStorage(f.id),
    register: c => track(ctx.register(ns(c))),
    registerMany: cs => track(ctx.registerMany(cs.map(ns))),
    registerSettingsPage: page => track(ctx.registerSettingsPage({ ...page, id: `${f.id}.${page.id || 'page'}` })),
    onDispose: fn => { track(fn) },
    onEvent: tracked(ctx.onEvent),
    setTimeout: tracked(ctx.setTimeout),
    setInterval: tracked(ctx.setInterval),
    addEventListener: tracked(ctx.addEventListener),
    socket: tracked(ctx.socket)
  }
}

const desktopMods = {
  id: BUNDLE_ID,
  name: 'Hermes Desktop Mods',
  description: "Look and tidy-up tweaks for Hermes Desktop, all in one (cards, sidebar, bubbles, quiet chrome, ...). Switch single features off in Cmd+K.",
  register(ctx) {
    const off = new Set(ctx.storage.get('off', []))
    const running = new Map() // feature id -> disposers

    const start = f => {
      if (running.has(f.id)) return
      const disposers = []
      const track = d => { if (typeof d === 'function') disposers.push(d); return d }
      running.set(f.id, disposers)
      try {
        const plugin = f.load()
        if (!plugin || typeof plugin.register !== 'function') throw new Error('no register()')
        // Some features return their own cleanup from register(); honour it so switching off is clean.
        track(plugin.register(featureContext(ctx, f, track)))
      } catch (err) {
        console.error(TAG, `feature ${f.id} failed to start; the others keep running`, err)
        stop(f)
      }
    }

    const stop = f => {
      const disposers = running.get(f.id)
      if (!disposers) return
      running.delete(f.id)
      for (const d of disposers.reverse()) {
        try { d() } catch (err) { console.error(TAG, `feature ${f.id} cleanup failed`, err) }
      }
    }

    const save = () => ctx.storage.set('off', [...off])

    for (const f of features) {
      ctx.register({
        id: `toggle.${f.id}`, area: 'palette',
        data: {
          id: `hermes-desktop-mods.toggle.${f.id}`,
          label: `Mods: switch ${f.label} on/off`,
          keywords: ['mods', 'ui', 'plugin', 'feature', f.id, f.label],
          run: () => {
            if (running.has(f.id)) { stop(f); off.add(f.id) } else { off.delete(f.id); start(f) }
            save()
            console.info(TAG, `${f.id} ${running.has(f.id) ? 'on' : 'off'}`)
          }
        }
      })
    }

    for (const f of features) if (!off.has(f.id)) start(f)
    ctx.onDispose(() => { for (const f of [...features].reverse()) stop(f) })
    console.info(TAG, `started ${running.size}/${features.length} features`, [...running.keys()])
  }
}

export default desktopMods
