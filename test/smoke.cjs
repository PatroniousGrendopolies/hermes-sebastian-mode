// Smoke test: load the bundle in headless Chromium against a fake SDK and compare
// with loading the 15 original plugins one by one.
// Run: /usr/local/bin/node test/smoke.cjs   (needs Playwright)
const path = require('path')
const fs = require('fs')
// Playwright: set PLAYWRIGHT_PATH to its folder, or `npm i playwright` so it resolves normally.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require.resolve('playwright'))
const ROOT = path.resolve(__dirname, '..')
const bundle = fs.readFileSync(path.join(ROOT, 'dist/hermes-desktop-mods/plugin.js'), 'utf8')
const feats = JSON.parse(fs.readFileSync(path.join(ROOT, 'features.json'), 'utf8')).map(f => f.id)
const originals = Object.fromEntries(feats.map(id => [id, fs.readFileSync(path.join(ROOT, 'features', id + '.js'), 'utf8')]))

const SDK = `
const noop = () => {}
const deep = () => new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : deep(), apply: () => Promise.resolve(null) })
export const host = new Proxy({}, { get: (t, k) => k === 'state' ? new Proxy({}, { get: () => ({ get: () => null, subscribe: () => noop, listen: () => noop }) }) : deep() })
export const requestTheme = name => { window.__themes.push(name) }
`
const REACT = `export const useSyncExternalStore = (s, g) => g(); export const useState = v => [v, () => {}]; export const useEffect = () => {}; export default {}`
const JSX = `export const jsx = (t, p) => ({ t, p }); export const jsxs = jsx; export const Fragment = 'f'`

function harness() {
  window.__themes = []
  window.makeCtx = (id, log) => {
    const disposers = []
    const track = d => { disposers.push(d); return d }
    const store = new Map()
    return {
      ctx: {
        source: 'plugin:' + id,
        register: c => { (window.__c = window.__c || []).push(c); log.push(c.area + ':' + c.id); return track(() => log.push('-' + c.area + ':' + c.id)) },
        registerMany: cs => track(() => cs.forEach(c => log.push('-' + c.id))),
        registerSettingsPage: () => track(() => {}),
        onDispose: fn => { track(fn) },
        onEvent: () => track(() => {}),
        setTimeout: (fn, ms) => { const t = setTimeout(fn, ms); return track(() => clearTimeout(t)) },
        setInterval: (fn, ms) => { const t = setInterval(fn, ms); return track(() => clearInterval(t)) },
        addEventListener: (tg, ty, l, o) => { tg.addEventListener(ty, l, o); return track(() => tg.removeEventListener(ty, l, o)) },
        socket: () => track(() => {}), rest: async () => null, os: {}, pet: { say: () => () => {}, clear: () => {} },
        runAction: () => ({ ok: true }), listActions: () => [], preview: {}, files: {}, i18n: { t: k => k },
        storage: { get: (k, f) => store.has(k) ? store.get(k) : f, set: (k, v) => store.set(k, v), remove: k => store.delete(k) }
      },
      dispose: () => disposers.reverse().forEach(d => d())
    }
  }
}

;(async () => {
  const browser = await chromium.launch()
  const run = async (label, sources) => {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.setContent(`<html><head><script type="importmap">${JSON.stringify({ imports: {
      '@hermes/plugin-sdk': 'data:text/javascript,' + encodeURIComponent(SDK),
      'react': 'data:text/javascript,' + encodeURIComponent(REACT),
      'react/jsx-runtime': 'data:text/javascript,' + encodeURIComponent(JSX) } })}</script></head><body><div id="root"></div></body></html>`)
    await page.evaluate(harness)
    const res = await page.evaluate(async srcs => {
      const log = []; const handles = []
      for (const [id, src] of srcs) {
        const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
        const mod = await import(url)
        const h = window.makeCtx(id, log); handles.push(h)
        mod.default.register(h.ctx)
      }
      await new Promise(r => setTimeout(r, 1500))
      const styles = document.querySelectorAll('style').length
      const contribs = log.filter(x => !x.startsWith('-')).length
      const toggles = (window.__c || []).filter(c => c.area === 'palette' && String(c.id).startsWith('toggle.'))
      const tgl = {}
      for (const t of toggles) {
        const before = document.querySelectorAll('style').length
        t.data.run(); await new Promise(r => setTimeout(r, 200))
        const offN = document.querySelectorAll('style').length
        t.data.run(); await new Promise(r => setTimeout(r, 400))
        tgl[t.id.slice(7)] = [before, offN, document.querySelectorAll('style').length]
      }
      handles.forEach(h => h.dispose())
      await new Promise(r => setTimeout(r, 300))
      return { styles, tgl, contribs, stylesAfter: document.querySelectorAll('style').length, themes: window.__themes }
    }, sources)
    await page.close()
    return { label, ...res, errors }
  }
  const a = await run('originals', feats.map(id => [id, originals[id]]))
  const b = await run('bundle', [['hermes-desktop-mods', bundle]])
  console.log(JSON.stringify(a)); console.log(JSON.stringify(b))
  const featErrors = b.errors.filter(e => e.includes('failed to start'))
  const ok = b.styles === a.styles && b.contribs === a.contribs + feats.length && b.stylesAfter <= a.stylesAfter && Object.entries(b.tgl || {}).every(([k, [x, y, z]]) => x === z && (y < x || ['edge-peek-delay','quiet-preview-browsing','warm-theme','gateway-order'].includes(k))) && featErrors.length === 0
  console.log(ok ? 'PASS' : 'FAIL', `styles ${b.styles}/${a.styles}, contributions ${b.contribs} (= ${a.contribs} + ${feats.length} toggles), styles after dispose ${b.stylesAfter}`)
  await browser.close()
  process.exit(ok ? 0 : 1)
})()
