/**
 * Sidebar v1 (Hermes v1 redesigned "Chats" sidebar), design notes:
 *  1. No big "Chats" wordmark and no "New chat ⌘N" row (with its profile picker) at the top.
 *     The header's icons (mark read, filter, search) stay, right-aligned in a slimmer band
 *     that still drags the window. ⌘N is Desktop's own keybind (session.new), untouched.
 *  2. Scrolling UP while the list is already at the top reveals the search field (Desktop's
 *     own reveal, by clicking its search toggle). Esc / the toggle still put it away.
 */
const CSS = `
.portal-sidebar-head .portal-sidebar-brand { display: none !important; }
.portal-sidebar-head { justify-content: flex-end !important; padding-block: 6px 2px !important; }
[data-slot="new-session-split"] { display: none !important; }
/* search field is a round pill with only the magnifier: no placeholder, keycaps or other marks. */
.portal-sidebar .portal-sidebar-search { border-radius: 999px !important; }
.portal-sidebar .portal-sidebar-search input::placeholder { color: transparent !important; }
.portal-sidebar .portal-sidebar-search > :not(svg:first-child):not(input):not(:has(input)) { display: none !important; }
.portal-sidebar .portal-sidebar-search :is(.portal-kbd, [data-slot="session-search-shortcut"], kbd) { display: none !important; }
/* no "Mark all as read" either: the header holds no buttons at all now. */
.portal-sidebar-head [data-slot="portal-sidebar-head-actions"] > button:not([aria-label^="Search" i]) { display: none !important; }
/* Dropping a file on the chat bar: native's only cue was the spectrum line we hide, so show our own. */
:root[data-shell='portal'] [data-slot='composer-root'][data-drag-active] { position: relative; }
:root[data-shell='portal'] [data-slot='composer-root'][data-drag-active]::after {
  content: "Drop to attach"; position: absolute; inset: 0; z-index: 50; pointer-events: none;
  display: flex; align-items: center; justify-content: center;
  border: 2px dashed currentColor; border-radius: 18px; font-size: 13px; font-weight: 600;
  background: color-mix(in srgb, var(--ui-chat-surface-background, #111) 82%, transparent);
}
/* the status tray above the chat bar sits on it like a tab: 10px narrower than the bar
   (5px each side, inside its rounded top corners), its square bottom flush on the bar's top edge.
   The bar keeps its own rounded top corners instead of squaring them under the tray. */
:root[data-shell='portal'] [data-redesigned-composer]:has(> [data-portal-composer]) [data-slot='composer-status-stack'] > div {
  margin-inline: calc(5px + var(--portal-radius-composer, 12px)) !important; margin-bottom: 0 !important;
  border-bottom-left-radius: 0 !important; border-bottom-right-radius: 0 !important;
}
:root[data-shell='portal'] [data-redesigned-composer]:has(.status-drawer:not([data-collapsed]) [data-slot='composer-status-stack']) > [data-portal-composer] [data-slot='composer-surface'] {
  border-top-left-radius: var(--portal-radius-composer) !important; border-top-right-radius: var(--portal-radius-composer) !important;
}
/* screenshots he attaches sit on the right with his own messages, not on the left. */
[data-slot="aui_user-message-root"] > .mb-2.flex.flex-wrap { justify-content: flex-end !important; }
/* the bot card's menu (right-click or ⋮) keeps only "Edit…". */
.portal-agent-menu :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="separator"], [role="group"] > [data-slot*="label"], [data-slot*="menu-label"]):not([data-sv-keep]) { display: none !important; }
/* the search field slides open smoothly (and slides shut before it unmounts). */
.portal-sidebar-search-row { animation: sv-search-in 240ms cubic-bezier(.2,.8,.2,1); overflow: hidden; transform-origin: top; }
.portal-sidebar-search-row[data-sv-closing] { animation: sv-search-out 180ms ease-in forwards; }
@keyframes sv-search-in { from { max-height: 0; opacity: 0; transform: translateY(-6px); } to { max-height: 64px; opacity: 1; transform: none; } }
@keyframes sv-search-out { from { max-height: 64px; opacity: 1; transform: none; } to { max-height: 0; opacity: 0; transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .portal-sidebar-search-row { animation: none !important; } }
/* machine names (e.g. "Mac Mini") in soft grey, not prominent. */
.portal-sidebar [data-slot="gateway-heading"] :is(.portal-machine-name, .portal-machine-count) { color: color-mix(in srgb, currentColor 45%, transparent) !important; font-weight: 500 !important; }
.portal-sidebar [data-slot="gateway-heading"] { background: transparent !important; }
/* the sidebar's resize line sat ~6px right of the sidebar's edge (in the gap before the
   chat); pull the vertical sashes back onto the edge. */
[role="separator"][data-sash-overlap="trailing"].cursor-col-resize { transform: translateX(-6px); }
/* machine headings (e.g. "Mac Mini") scroll away with the list instead of sticking on top. */
.portal-sidebar [data-slot='gateway-group'] > [data-slot='gateway-heading'] { position: relative !important; top: auto !important; }
/* typing starts beside the + on the single row; the draft only gets its own full-width row
   once it reaches ~80% of the way to the model picker (JS sets data-sv-inline / data-sv-grow). */
:root[data-shell='portal'] [data-portal-composer] .portal-composer-body[data-sv-inline]:not([data-dictating]):not([data-voice-active]) {
  grid-template-columns: auto minmax(6rem, 1fr) auto !important;
  grid-template-areas: 'q q q' 'chips chips chips' 'add field tools' !important;
}
:root[data-shell='portal'] [data-portal-composer] .portal-composer-body[data-sv-inline] .portal-composer-field { padding: 0 !important; }
:root[data-shell='portal'] [data-portal-composer] .portal-composer-body[data-sv-inline] [data-slot='composer-rich-input'] {
  --composer-input-min-height: 2.25rem; min-height: 2.25rem !important; padding: calc((var(--composer-control-size) - 1lh) / 2) 4px !important;
}
:root[data-shell='portal'] [data-portal-composer] .portal-composer-body[data-sv-grow]:not([data-expanded]):not([data-dictating]):not([data-voice-active]) {
  grid-template-columns: auto minmax(0, 1fr) auto !important;
  grid-template-areas: 'q q q' 'chips chips chips' 'field field field' 'add . tools' !important; row-gap: 2px;
}
/* the sidebar keeps one width whatever the open bot's layout (a browser tab used to
   re-split the window by weight and squeeze or stretch it). JS tags the track and sets the width. */
[data-sv-sbtrack]:not([data-sv-sbdrag]) { flex: 0 0 var(--sv-sbw, 280px) !important; max-width: var(--sv-sbw, 280px) !important; }
/* no filter button in the sidebar header. */
.portal-sidebar-head [data-slot="portal-sidebar-filter-toggle"] { display: none !important; }
/* Composer hint names the bot of THIS chat. Native takes the name from the app-wide "active
   profile" (e.g. another bot after a New chat with it), not from the open chat. */
[data-slot="portal-composer-placeholder"][data-sv-name] > * { display: none !important; }
[data-slot="portal-composer-placeholder"][data-sv-name]::after { content: "Ask " attr(data-sv-name) " anything"; }
/* no "Agents" header row at all (label, count, new group chat): only the agents. */
.portal-sidebar [data-slot="agent-section"] > [data-slot="sidebar-section-label"] { display: none !important; }
/* no agent count badge next to "Agents". */
.portal-sidebar .portal-section-count { display: none !important; }
/* no "Connected" on machine rows; only a problem (offline etc.) shows. */
.portal-sidebar [data-slot='gateway-heading'][data-tone='online'] .portal-machine-status { display: none !important; }
/* no "Hidden agents" shelf (and its red attention dot) at the bottom of the list. */
.portal-sidebar .portal-hidden-agents { display: none !important; }
/* smaller send / stop buttons in the composer. */
:root[data-shell='portal'] [data-portal-composer] :is(.portal-composer-send, .portal-composer-stop, .portal-composer-talk) {
  width: 1.75rem !important; height: 1.75rem !important; min-width: 0 !important;
}
:root[data-shell='portal'] [data-portal-composer] :is(.portal-composer-send, .portal-composer-stop, .portal-composer-talk) :is(svg, .codicon) { transform: scale(.85); }
/* no search button; scrolling up at the top of the list is the only way in. */
.portal-sidebar-head button[aria-label^="Search" i] { display: none !important; }
/* no purple/red spectrum line under the composer. */
.portal-composer-edge { display: none !important; }
/* bot name centred at the top of the chat, as a rounder pill. */
:root[data-shell='portal'] .chat-agent-chip-anchor:not([data-placement='band']) {
  inset-inline-start: 50% !important; transform: translateX(-50%);
}
:root[data-shell='portal'] [data-slot='portal-simple-panel-toggle']:has(.chat-agent-chip) { position: relative; }
:root[data-shell='portal'] .portal-simple-chip-host:has(.chat-agent-chip) {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 2;
}
:root[data-shell='portal'] .chat-agent-chip {
  border-radius: 999px !important; block-size: 2.25rem !important;
  padding-inline: 0.375rem 1rem !important; max-inline-size: 16rem !important;
}
:root[data-shell='portal'] .chat-agent-chip-avatar { border-radius: 999px !important; overflow: hidden; }
`

function scrollerFor(el, stop) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) return n
  }
  return null
}

export default {
  id: 'sidebar-v1',
  name: 'Sidebar v1',
  register(ctx) {
    const style = document.createElement('style')
    style.dataset.sidebarV1 = ''
    style.textContent = CSS
    document.head.appendChild(style)

    // Composer hint: the open chat's own bot name (from this pane's name pill). Without the native
    // pill (bot-name-pill replaces it), use the route's ?profile= matched to its sidebar card.
    const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
    const nameFromRoute = () => {
      const m = /[?&]profile=([^&]+)/.exec(location.hash || location.search || '')
      const prof = m ? decodeURIComponent(m[1]) : ''
      if (prof) {
        for (const n of document.querySelectorAll('[data-slot="agent-group"] .portal-agent-name')) if (norm(n.textContent) === norm(prof)) return n.textContent.trim()
        return prof
      }
      return document.querySelector('[data-slot="agent-group"][data-ar-picked] .portal-agent-name')?.textContent?.trim() || ''
    }
    window.addEventListener('hashchange', () => { if (!raf) raf = setTimeout(fixHints, 50) })
    let raf = 0
    const fixHints = () => {
      raf = 0
      for (const ph of document.querySelectorAll('[data-slot="portal-composer-placeholder"]')) {
        let n = ph.parentElement, chip = null
        for (let i = 0; n && i < 25 && !chip; i++, n = n.parentElement) chip = n.querySelector('.chat-agent-chip-name, [data-slot="chat-agent-chip-name"]')
        let name = chip?.textContent?.trim()
        if (!name) name = nameFromRoute()
        if (name) { if (ph.getAttribute('data-sv-name') !== name) ph.setAttribute('data-sv-name', name) }
        else if (ph.hasAttribute('data-sv-name')) ph.removeAttribute('data-sv-name')
      }
    }
    const mo = new MutationObserver(() => { if (!raf) raf = setTimeout(fixHints, 500) })
    mo.observe(document.body, { childList: true, subtree: true })
    fixHints()
    // "<bot> has new activity" pop-ups: Desktop's own opt-in pref (hermes-bots plugin storage).
    // off for good. Takes effect from the next window reload.
    try { localStorage.setItem('hermes.plugin.hermes-bots.activity-toasts', 'false') } catch {}

    // Composer row: inline until the draft reaches 80% of the single-row field, then its own row.
    const probe = document.createElement('span')
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;pointer-events:none;left:-9999px;top:0'
    const layoutComposer = () => {
      for (const body of document.querySelectorAll('[data-portal-composer] .portal-composer-body')) {
        const ed = body.querySelector("[data-slot='composer-rich-input']")
        if (!ed) continue
        const add = body.querySelector('.portal-composer-add'), tools = body.querySelector('.portal-composer-tools')
        const track = body.clientWidth - (add?.offsetWidth || 0) - (tools?.offsetWidth || 0) - 16
        const text = ed.innerText || ''
        let inline = false, grow = false
        if (track > 0 && !/\n./.test(text.trim())) {
          const cs = getComputedStyle(ed)
          probe.style.font = cs.font; probe.style.letterSpacing = cs.letterSpacing
          probe.textContent = text.trim()
          if (!probe.isConnected) document.body.appendChild(probe)
          const w = probe.getBoundingClientRect().width
          const was = body.hasAttribute('data-sv-inline')
          const limit = track * (was ? 0.8 : 0.75)
          inline = w <= limit
          grow = !inline && !!text.trim()
        } else grow = !!text.trim()
        if (inline !== body.hasAttribute('data-sv-inline')) body.toggleAttribute('data-sv-inline', inline)
        if (grow !== body.hasAttribute('data-sv-grow')) body.toggleAttribute('data-sv-grow', grow)
      }
    }
    const onInput = (e) => { if (e.target?.closest?.('[data-portal-composer]')) requestAnimationFrame(layoutComposer) }
    document.addEventListener('input', onInput, true)
    window.addEventListener('resize', layoutComposer)
    const layoutTimer = setInterval(layoutComposer, 1000)
    layoutComposer()
    ctx.onDispose(() => {
      document.removeEventListener('input', onInput, true); window.removeEventListener('resize', layoutComposer)
      clearInterval(layoutTimer); probe.remove()
      document.querySelectorAll('[data-sv-inline],[data-sv-grow]').forEach(e => { e.removeAttribute('data-sv-inline'); e.removeAttribute('data-sv-grow') })
    })

    // Fixed sidebar width. The track is the sidebar's ancestor that is a child of the main
    // flex row; it is a weight-based flex track natively. Dragging its edge still works: the
    // override lifts during the drag and the new width is remembered on release.
    let sbw = Number(ctx.storage?.get?.('sidebar-width')) || 0
    const findTrack = () => {
      let n = document.querySelector('.portal-sidebar')
      while (n && n.parentElement) {
        const p = n.parentElement, cs = getComputedStyle(p)
        if (cs.display === 'flex' && cs.flexDirection === 'row' && p.children.length > 1 && p.getBoundingClientRect().width > n.getBoundingClientRect().width + 100) return n
        n = p
      }
      return null
    }
    const pinWidth = () => {
      const tr = findTrack()
      document.querySelectorAll('[data-sv-sbtrack]').forEach(e => { if (e !== tr) e.removeAttribute('data-sv-sbtrack') })
      if (!tr) return
      if (!sbw) { const w = Math.round(tr.getBoundingClientRect().width); sbw = w >= 200 && w <= 600 ? w : 280 }
      document.documentElement.style.setProperty('--sv-sbw', sbw + 'px')
      if (!tr.hasAttribute('data-sv-sbtrack')) tr.setAttribute('data-sv-sbtrack', '')
    }
    const onSashDown = (e) => {
      const sash = e.target?.closest?.('[role="separator"]')
      const tr = document.querySelector('[data-sv-sbtrack]')
      if (!sash || !tr) return
      const r = tr.getBoundingClientRect(), x = e.clientX
      if (Math.abs(x - r.right) > 14 && Math.abs(x - r.left) > 14) return
      tr.setAttribute('data-sv-sbdrag', '')
      const up = () => {
        window.removeEventListener('pointerup', up, true)
        requestAnimationFrame(() => {
          const w = Math.round(tr.getBoundingClientRect().width)
          if (w >= 160 && w <= 700) { sbw = w; try { ctx.storage?.set?.('sidebar-width', w) } catch {} }
          tr.removeAttribute('data-sv-sbdrag'); pinWidth()
        })
      }
      window.addEventListener('pointerup', up, true)
    }
    document.addEventListener('pointerdown', onSashDown, true)
    const pinTimer = setInterval(pinWidth, 700)
    pinWidth()

    // Hermes scrolls the sidebar by itself (it centres the "selected" bot, often a stale one, and
    // restores an old saved position), which made the list jump on Cmd+Up/Down. Only the user's
    // own scrolling and our explicit steps may move it: script writes to scrollTop are dropped.
    const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')
    const guard = () => {
      const sb = document.querySelector('.portal-sidebar')
      let sc = sb
      while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
      if (!sc || sc.__svGuard) return
      sc.__svGuard = true
      Object.defineProperty(sc, 'scrollTop', {
        configurable: true,
        get() { return desc.get.call(this) },
        set(v) { if (window.__svScrollOK) desc.set.call(this, v) },
      })
    }
    const guardTimer = setInterval(guard, 1000)
    guard()
    ctx.onDispose(() => {
      document.removeEventListener('pointerdown', onSashDown, true)
      clearInterval(pinTimer); clearInterval(guardTimer)
      document.querySelectorAll('[data-sv-sbtrack]').forEach(e => e.removeAttribute('data-sv-sbtrack'))
      document.documentElement.style.removeProperty('--sv-sbw')
      document.querySelectorAll('*').forEach(e => { if (e.__svGuard) { delete e.scrollTop; e.__svGuard = false } })
    })

    // Agent menu: tag its "Edit…" item so the CSS above can hide everything else.
    const tagMenus = () => {
      for (const m of document.querySelectorAll('.portal-agent-menu')) {
        for (const it of m.querySelectorAll('[role="menuitem"]')) {
          if (/^edit\b/i.test((it.textContent || '').trim()) && !it.hasAttribute('data-sv-keep')) it.setAttribute('data-sv-keep', '')
        }
      }
    }
    const menuMo = new MutationObserver(tagMenus)
    menuMo.observe(document.body, { childList: true })
    ctx.onDispose(() => menuMo.disconnect())
    // With its header hidden the Agents section can't be reopened by hand: keep it open.
    const keepOpen = () => {
      const sec = document.querySelector('.portal-sidebar [data-slot="agent-section"][data-open="false"]')
      sec?.querySelector('[data-slot="sidebar-section-label"] .portal-section-title')?.click()
    }
    const openTimer = setInterval(keepOpen, 1500)
    keepOpen()
    ctx.onDispose(() => clearInterval(openTimer))
    ctx.onDispose(() => {
      mo.disconnect(); if (raf) clearTimeout(raf)
      document.querySelectorAll('[data-sv-name]').forEach(e => e.removeAttribute('data-sv-name'))
    })

    let last = 0
    const findToggle = (side) => side.querySelector('.portal-sidebar-head button[aria-label^="Search" i][aria-expanded]')
      || [...document.querySelectorAll('.portal-sidebar-search-toggle[aria-expanded]')].find(b => /search/i.test(b.getAttribute('aria-label') || ''))
    const onWheel = (e) => {
      const side = e.target?.closest?.('.portal-sidebar, [data-tour="sessions-sidebar"]')
      if (!side) return
      if (e.deltaY > 0) {
        // Scrolling down puts an empty search field away again (a typed search stays).
        const tg = findToggle(side)
        const input = side.querySelector('.portal-sidebar-search input')
        if (tg && tg.getAttribute('aria-expanded') === 'true' && !(input && input.value) && Date.now() - last > 600) {
          last = Date.now()
          const row = side.querySelector('.portal-sidebar-search-row')
          if (row) { row.setAttribute('data-sv-closing', ''); setTimeout(() => tg.click(), 170) } else tg.click()
        }
        return
      }
      if (e.deltaY === 0) return
      const sc = scrollerFor(e.target, side.parentElement)
      if (sc && sc.scrollTop > 0) return
      const now = Date.now()
      if (now - last < 600) return
      // The button itself is hidden (CSS), but .click() still works on it.
      const toggle = side.querySelector('.portal-sidebar-head button[aria-label^="Search" i][aria-expanded]')
        || [...document.querySelectorAll('.portal-sidebar-search-toggle[aria-expanded]')].find(b => /search/i.test(b.getAttribute('aria-label') || ''))
      if (!toggle || toggle.getAttribute('aria-expanded') === 'true') return
      last = now
      toggle.click()
    }
    window.addEventListener('wheel', onWheel, { capture: true, passive: true })

    ctx.onDispose(() => {
      window.removeEventListener('wheel', onWheel, { capture: true })
      style.remove()
    })
  }
}
