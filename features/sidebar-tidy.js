/**
 * Sidebar Tidy: the left sidebar always opens on Bots, the SESSIONS | BOTS | FEED
 * tab strip is replaced by a small "Bots ▾" dropdown header (Bots / Sessions), and
 * the Bots search box stays hidden until you pull down (wheel-up at the top of the
 * list), press ⌘⇧F (session.focusSearch), or ⌘F while focus is in the bots column.
 *
 * Purely DOM-level: the original tab strip stays in the DOM (hidden) and the dropdown
 * "clicks" its tabs, so Desktop's own layout state is untouched. Nothing React owns
 * is edited except data-st-* attributes and inline-free CSS.
 * To disable: rename plugin.js to plugin.js.disabled and reload plugins.
 */
import { host } from '@hermes/plugin-sdk'

const STYLE_ID = 'hermes-sidebar-tidy-style'
const SEARCH_SEL = 'input[aria-label="Search bots and group chats"], input[placeholder^="Search bots and group chats"]'
const CSS = `
/* Structural (no JS marker needed), so a React re-render can't flash the original
   layout for a frame: that flash was the sidebar jitter. */
div[class*="px-2.5"][class*="items-center"]:has(> div > :is(input[aria-label="Search bots and group chats"], input[placeholder^="Search bots and group chats"])):not([data-st-open]) {
  overflow: hidden; max-height: 0; opacity: 0; visibility: hidden; padding-top: 0 !important; padding-bottom: 0 !important;
}
div[class*="justify-between"]:has(> span[class*="uppercase"]):has(button[aria-label="New bot or group chat"]) {
  align-items: center; min-height: 36px; padding-top: 6px !important; padding-bottom: 6px !important;
}
div[class*="justify-between"]:has(button[aria-label="New bot or group chat"]) > span[class*="uppercase"] { display: none !important; }
div[class*="justify-between"]:has(button[aria-label="New bot or group chat"]) button:has(i.codicon-bell, i.codicon-bell-slash) { display: none !important; }

[data-st-strip="flow"] { display: none !important; }
[data-st-strip="drag"] { position: absolute !important; inset: 0 !important; opacity: 0 !important; pointer-events: none !important; }
[data-st-label] { display: none !important; }
[data-st-search] {
  overflow: hidden; max-height: 0; opacity: 0; visibility: hidden;
  padding-top: 0 !important; padding-bottom: 0 !important;
  transition: none;
}
[data-st-search][data-st-open] {
  max-height: 48px; opacity: 1; visibility: visible; padding-bottom: 6px !important;
  transition: max-height .22s ease, opacity .18s ease, padding .22s ease, visibility 0s;
}
.st-head { display: flex; align-items: center; min-width: 0; flex: 1 1 auto; padding: 0 6px; -webkit-app-region: no-drag; }
/* Inside the roster header row: left edge aligned with the list, '+' round on the right. */
.st-head.st-in-row { flex: 0 1 auto; padding: 0; margin-left: -8px; }
.st-head.st-in-row .st-btn { font-size: 0.8125rem; padding: 4px 8px; }
/* Sessions view: first child of the sessions pane's nav group, above "New session". */
.st-head.st-in-pane { flex: 0 0 auto; width: 100%; padding: 0 0 4px; margin: 0; }
.st-head.st-in-pane .st-btn { font-size: 0.8125rem; padding: 4px 8px; }
/* Fallback: nowhere sensible to dock, so float over the top of the visible sidebar. */
.st-head.st-float { position: fixed; z-index: 2147482000; flex: 0 0 auto; padding: 0; background: var(--ui-sidebar-surface-background, var(--ui-editor-surface-background, #fff)); border-radius: 8px; }
.st-head.st-float .st-btn { font-size: 0.8125rem; padding: 4px 8px; }
[data-st-hdr] { align-items: center; min-height: 36px; padding-top: 6px !important; padding-bottom: 6px !important; }
[data-st-hide] { display: none !important; }
/* Left sidebar collapsed: no vertical SESSIONS / BOTS rail on the window edge (⌘B or the titlebar toggle reopens it). */
[data-st-hidetrack] { display: none !important; }
[data-st-plus] {
  width: 28px !important; height: 28px !important; min-width: 28px; border-radius: 50% !important; padding: 0 !important;
  display: inline-flex !important; align-items: center; justify-content: center;
  background: var(--ui-control-hover-background, rgba(0,0,0,.06)) !important;
  border: 1px solid color-mix(in srgb, var(--foreground, #111) 14%, transparent) !important;
  color: var(--foreground, #111) !important; -webkit-app-region: no-drag;
}
[data-st-plus]:hover { background: color-mix(in srgb, var(--foreground, #111) 14%, transparent) !important; }
[data-st-plus]:focus-visible { outline: 2px solid var(--ui-accent, currentColor); outline-offset: 2px; }
.st-btn {
  display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent; cursor: pointer;
  font: inherit; font-size: 0.75rem; font-weight: 600; letter-spacing: .02em; padding: 3px 6px; border-radius: 6px;
  color: var(--ui-text-secondary, #555); -webkit-app-region: no-drag;
}
.st-btn:hover, .st-btn[aria-expanded="true"] { background: var(--ui-control-hover-background, rgba(0,0,0,.06)); color: var(--foreground, #111); }
.st-caret { font-size: 0.72rem; opacity: .8; }
.st-menu {
  position: fixed; z-index: 2147483000; min-width: 150px; padding: 4px; border-radius: 10px;
  background: var(--ui-popover-background, var(--ui-editor-surface-background, #fff)); color: var(--foreground, #111);
  border: 1px solid var(--ui-border, rgba(0,0,0,.12)); box-shadow: 0 8px 24px rgba(0,0,0,.18);
  font-size: 0.8125rem;
}
.st-item { display: flex; align-items: center; gap: 8px; width: 100%; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; padding: 6px 8px; border-radius: 6px; cursor: pointer; }
.st-item:hover { background: var(--ui-control-hover-background, rgba(0,0,0,.06)); }
.st-check { width: 12px; visibility: hidden; }
.st-item[aria-checked="true"] .st-check { visibility: visible; }
`

const MODES = [
  { key: 'bots', label: 'Bots' },
  { key: 'sessions', label: 'Sessions' }
]

function tabKey(tab) {
  const id = (tab.getAttribute('data-tree-tab') || '').toLowerCase()
  const label = (tab.getAttribute('aria-label') || tab.textContent || '').trim().toLowerCase()
  // Exact ids only: 'hermes-bots:routines' (Scheduled jobs) contains 'bots' but is not the Bots pane.
  if (id === 'sessions') return 'sessions'
  if (id === 'hermes-bots:pane' || id === 'bots') return 'bots'
  for (const m of MODES) if (label === m.key) return m.key
  return null
}

function findStrip() {
  for (const s of document.querySelectorAll('[data-zone-tabstrip]')) {
    const tabs = [...s.querySelectorAll('[role="tab"]')]
    const keys = new Set(tabs.map(tabKey))
    if (keys.has('bots') && keys.has('sessions')) return s
  }
  return null
}

// Any tab for a mode, anywhere (the strip may be unmounted in Sessions view).
function anyTab(key) {
  return [...document.querySelectorAll('[role="tab"], [data-tree-tab]')].find(t => tabKey(t) === key) || null
}

function activateTab(tab) {
  if (!tab || tab.getAttribute('aria-selected') === 'true') return
  tab.focus({ preventScroll: true })
  tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
  setTimeout(() => {
    if (tab.getAttribute('aria-selected') === 'true') return
    // Fallback: the shell activates on pointerdown/up (drag-session onTap).
    const o = { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true }
    tab.dispatchEvent(new PointerEvent('pointerdown', o))
    tab.dispatchEvent(new PointerEvent('pointerup', o))
    tab.dispatchEvent(new MouseEvent('click', o))
  }, 60)
}


// Really on screen: laid out, not hidden/inert, and not covered by another pane.
// Desktop keeps the inactive Bots pane laid out UNDER the Sessions pane, so a
// non-zero rect alone lied (the dropdown sat in the covered roster header).
function seen(el) {
  if (!el || !el.isConnected) return false
  const r = el.getBoundingClientRect()
  if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) return false
  if (el.closest('[aria-hidden="true"], [inert]')) return false
  if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false
  const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2))
  const y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))
  const hit = document.elementFromPoint(x, y)
  return !!hit && el.contains(hit)
}

export default {
  id: 'sidebar-tidy',
  name: 'Sidebar Tidy',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    let head = null
    let curStrip = null
    let btn = null
    let menu = null
    let defaulted = false
    let lastHide = 0
    let raf = 0
    const cleanups = []

    const searchInput = () => document.querySelector(SEARCH_SEL)
    const searchRow = () => {
      const input = searchInput()
      if (!input) return null
      return input.closest('div[class*="px-2.5"]') || input.parentElement?.parentElement || null
    }
    const isOpen = () => !!searchRow()?.hasAttribute('data-st-open')
    const setOpen = (open, focus) => {
      const row = searchRow()
      if (!row) return
      if (open) {
        row.setAttribute('data-st-open', '')
        if (focus) requestAnimationFrame(() => searchInput()?.focus({ preventScroll: true }))
      } else if (row.hasAttribute('data-st-open')) {
        row.removeAttribute('data-st-open')
        lastHide = Date.now()
      }
    }
    const canHide = () => {
      const input = searchInput()
      const row = searchRow()
      return !!input && !input.value && !(row && row.contains(document.activeElement))
    }

    // The Bots roster's own header row: "BOTS" label on the left, bell + '+' on the right.
    function rosterHeader() {
      for (const icon of document.querySelectorAll('button i.codicon-add')) {
        const row = icon.closest('div[class*="justify-between"]')
        if (!row || !row.querySelector(':scope > span[class*="uppercase"]')) continue
        if (row.closest('[data-st-head]')) continue
        return row
      }
      return null
    }

    function tidyRosterHeader(row) {
      if (!row.hasAttribute('data-st-hdr')) row.setAttribute('data-st-hdr', '')
      const label = row.querySelector(':scope > span[class*="uppercase"]')
      if (label && !label.hasAttribute('data-st-label')) label.setAttribute('data-st-label', '')
      for (const b of row.querySelectorAll('button')) {
        if (b.querySelector('i.codicon-bell, i.codicon-bell-slash')) {
          if (!b.hasAttribute('data-st-hide')) b.setAttribute('data-st-hide', '')
        } else if (b.querySelector('i.codicon-add') && !b.hasAttribute('data-st-plus')) {
          b.setAttribute('data-st-plus', '')
        }
      }
    }

    // Sessions pane (app/chat/sidebar/index.tsx): Sidebar[data-tour=sessions-sidebar] > SidebarContent > first SidebarGroup (nav rows).
    function sessionsGroup() {
      for (const pane of document.querySelectorAll('[data-tour="sessions-sidebar"]')) {
        if (!seen(pane)) continue
        const nav = pane.querySelector('[data-slot="sidebar-group"]')
        if (nav) return nav
      }
      return null
    }

    function placeHead(strip) {
      const row = rosterHeader()
      if (row) tidyRosterHeader(row)
      // A hidden roster (Sessions view keeps it mounted but display:none) can't host the dropdown.
      const shown = seen(row)
      if (row && shown) {
        if (head.parentElement !== row || row.firstElementChild !== head) row.insertBefore(head, row.firstChild)
        head.classList.add('st-in-row')
        head.classList.remove('st-in-pane')
      } else if (sessionsGroup()) {
        // Sessions view: the dropdown heads the sessions pane, above "New session", so you can switch back.
        const group = sessionsGroup()
        head.classList.remove('st-in-row')
        head.classList.add('st-in-pane')
        if (head.parentElement !== group || group.firstElementChild !== head) group.insertBefore(head, group.firstChild)
      } else {
        // Neither pane is on screen: park the dropdown beside the (hidden) tab strip.
        head.classList.remove('st-in-row', 'st-in-pane')
        if (strip && head.parentElement !== strip.parentElement) strip.after(head)
      }
    }

    // The visible sessions pane (docked or in the narrow overlay), else null.
    function visibleSessionsPane() {
      for (const pane of document.querySelectorAll('[data-tour="sessions-sidebar"]')) {
        const r = pane.getBoundingClientRect()
        if (r.width > 40 && r.height > 40 && seen(pane)) return pane
      }
      return null
    }

    // Last resort so the way back to Bots never disappears: float the dropdown.
    let lastSig = ''
    function ensureVisible() {
      const r = head.getBoundingClientRect()
      const docked = !head.classList.contains('st-float') && seen(head)
      const pane = visibleSessionsPane()
      if ((!docked || head.classList.contains('st-float')) && pane) {
        const pr = pane.getBoundingClientRect()
        if (!head.classList.contains('st-float')) {
          head.classList.remove('st-in-row', 'st-in-pane')
          head.classList.add('st-float')
        }
        if (head.parentElement !== document.body) document.body.appendChild(head)
        const L = Math.round(pr.left + pr.width - 96) + 'px', T = Math.round(pr.top + 8) + 'px'
        if (head.style.left !== L) head.style.left = L
        if (head.style.top !== T) head.style.top = T
      } else if (head.classList.contains('st-float') && !pane) {
        head.classList.remove('st-float')
        head.style.left = head.style.top = ''
      }
      const sig = JSON.stringify({ cls: head.className, parent: head.parentElement?.tagName + '.' + String(head.parentElement?.className || '').slice(0, 40), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width)], pane: !!pane, strip: !!curStrip, group: !!sessionsGroup() })
      if (sig !== lastSig) { lastSig = sig; console.error('[sidebar-tidy] placement (info, not an error)', sig) }
    }

    function currentMode(strip) {
      const sel = strip?.querySelector('[role="tab"][aria-selected="true"]')
      if (sel) return tabKey(sel)
      return (sessionsGroup() || visibleSessionsPane()) && !seen(rosterHeader()) ? 'sessions' : 'bots'
    }

    function closeMenu() {
      menu?.remove()
      menu = null
      btn?.setAttribute('aria-expanded', 'false')
    }

    function openMenu(strip) {
      closeMenu()
      const mode = currentMode(strip)
      menu = document.createElement('div')
      menu.className = 'st-menu'
      menu.setAttribute('role', 'menu')
      for (const m of MODES) {
        const it = document.createElement('button')
        it.type = 'button'
        it.className = 'st-item'
        it.setAttribute('role', 'menuitemradio')
        it.setAttribute('aria-checked', String(m.key === mode))
        it.setAttribute('data-st-choice', m.key)
        it.innerHTML = '<span class="st-check">✓</span><span></span>'
        it.lastChild.textContent = m.label
        it.addEventListener('click', e => {
          e.stopPropagation()
          const tab = (strip && [...strip.querySelectorAll('[role="tab"]')].find(t => tabKey(t) === m.key)) || anyTab(m.key)
          closeMenu()
          // Bots: the official way to front Desktop's Bots pane (works even when the
          // tab strip isn't mounted in Sessions view). Sessions: its tab.
          if (m.key === 'bots') { try { host?.revealPane?.('hermes-bots:pane') } catch {} }
          activateTab(tab)
        })
        menu.appendChild(it)
      }
      document.body.appendChild(menu)
      const r = btn.getBoundingClientRect()
      menu.style.left = Math.max(4, r.left) + 'px'
      menu.style.top = r.bottom + 4 + 'px'
      btn.setAttribute('aria-expanded', 'true')
    }

    function ensureHeader(strip) {
      if (strip && !strip.parentElement) return
      curStrip = strip || null
      if (!head) {
        head = document.createElement('div')
        head.className = 'st-head'
        head.setAttribute('data-st-head', '')
        btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'st-btn'
        btn.setAttribute('aria-haspopup', 'menu')
        btn.setAttribute('aria-expanded', 'false')
        btn.innerHTML = '<span class="st-title">Bots</span><span class="st-caret">▾</span>'
        btn.addEventListener('pointerdown', e => e.stopPropagation())
        btn.addEventListener('click', e => {
          e.stopPropagation()
          menu ? closeMenu() : openMenu(curStrip)
        })
        head.appendChild(btn)
      }
      const row = rosterHeader()
      const group = sessionsGroup()
      const gr = group?.getBoundingClientRect()
      const dockable = seen(row) || (!!gr && gr.width > 40 && gr.top >= 0 && gr.top < innerHeight)
      if (dockable || !visibleSessionsPane()) {
        if (head.classList.contains('st-float')) { head.classList.remove('st-float'); head.style.left = head.style.top = '' }
        placeHead(strip)
      }
      ensureVisible()
      const mode = currentMode(strip)
      const m = MODES.find(x => x.key === mode)
      const title = btn.querySelector('.st-title')
      if (m && title.textContent !== m.label) title.textContent = m.label
    }

    // Collapsed left zone = a 28px rail of vertical tabs (tree-group.tsx CollapsedZoneRail).
    // Hide its whole flex track so nothing is left on the edge.
    function hideCollapsedRail() {
      let track = null
      for (const t of document.querySelectorAll('[data-tree-tab][data-vertical]')) {
        const k = tabKey(t)
        if (k !== 'bots' && k !== 'sessions') continue
        for (let n = t; n?.parentElement; n = n.parentElement) {
          if (n.parentElement.hasAttribute('data-tree-split')) { track = n; break }
        }
        // Never hide a track that also holds a live (expanded) pane, e.g. the chat.
        if (track && track.querySelector('[data-tree-tab]:not([data-vertical])')) track = null
        if (track) break
      }
      for (const n of document.querySelectorAll('[data-st-hidetrack]')) if (n !== track) n.removeAttribute('data-st-hidetrack')
      if (track && !track.hasAttribute('data-st-hidetrack')) track.setAttribute('data-st-hidetrack', '')
    }

    function scan() {
      raf = 0
      hideCollapsedRail()
      const strip = findStrip()
      if (strip) {
        const drag = /\bh-full\b/.test(strip.className) || strip.className.includes('app-region:drag')
        const kind = drag ? 'drag' : 'flow'
        if (strip.getAttribute('data-st-strip') !== kind) strip.setAttribute('data-st-strip', kind)
        ensureHeader(strip)
        if (!defaulted) {
          defaulted = true
          const botsTab = [...strip.querySelectorAll('[role="tab"]')].find(t => tabKey(t) === 'bots')
          activateTab(botsTab)
        }
      }
      if (!strip && (sessionsGroup() || visibleSessionsPane() || seen(rosterHeader()))) ensureHeader(null)
      // Bots column: hide the "BOTS" label (the dropdown replaces it) + the search row.
      const row = searchRow()
      if (row) {
        if (!row.hasAttribute('data-st-search')) {
          row.setAttribute('data-st-search', '')
          if (searchInput().value) row.setAttribute('data-st-open', '')
        }
      }
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(scan) }

    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected', 'data-vertical'] })
    scan()

    function scrollerAt(target, pane) {
      for (let n = target; n && n !== pane.parentElement; n = n.parentElement) {
        if (n.nodeType !== 1) continue
        const oy = getComputedStyle(n).overflowY
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n
      }
      return null
    }

    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); cleanups.push(() => t.removeEventListener(ev, fn, opt)) }

    on(document, 'wheel', e => {
      const row = searchRow()
      if (!row || !(e.target instanceof Element)) return
      const pane = row.parentElement
      if (!pane || !pane.contains(e.target) || e.ctrlKey) return
      const sc = scrollerAt(e.target, pane)
      const top = !sc || sc.scrollTop <= 0
      if (e.deltaY < -1 && top && !isOpen() && Date.now() - lastHide > 400) setOpen(true, false)
      else if (e.deltaY > 1 && isOpen() && canHide()) setOpen(false)
    }, { passive: true, capture: true })

    on(document, 'pointerdown', e => {
      if (menu && !menu.contains(e.target) && !head?.contains(e.target)) closeMenu()
      const row = searchRow()
      if (row && isOpen() && !row.contains(e.target) && !searchInput().value) setOpen(false)
    }, true)

    on(document, 'keydown', e => {
      if (e.key === 'Escape') {
        if (menu) { closeMenu(); return }
        const row = searchRow()
        if (row && isOpen() && row.contains(document.activeElement) && !searchInput().value) {
          searchInput().blur()
          setOpen(false)
        }
        return
      }
      if ((e.key === 'f' || e.key === 'F') && e.metaKey && !e.ctrlKey && !e.altKey) {
        const row = searchRow()
        if (!row) return
        const inPane = row.parentElement?.contains(document.activeElement)
        if (e.shiftKey || inPane) {
          if (!e.shiftKey) { e.preventDefault(); e.stopPropagation() }
          setOpen(true, true)
        }
      }
    }, true)

    on(document, 'focusout', e => {
      const row = searchRow()
      if (!row || !row.contains(e.target)) return
      setTimeout(() => { if (isOpen() && canHide()) setOpen(false) }, 150)
    })
    on(document, 'input', e => {
      if (e.target === searchInput() && e.target.value) setOpen(true, false)
    })

    ctx.onDispose(() => {
      cleanups.forEach(f => f())
      mo.disconnect()
      cancelAnimationFrame(raf)
      closeMenu()
      head?.remove()
      style.remove()
      document.querySelectorAll('[data-st-strip]').forEach(n => n.removeAttribute('data-st-strip'))
      document.querySelectorAll('[data-st-label]').forEach(n => n.removeAttribute('data-st-label'))
      for (const a of ['data-st-hdr', 'data-st-hide', 'data-st-plus', 'data-st-hidetrack']) document.querySelectorAll(`[${a}]`).forEach(n => n.removeAttribute(a))
      document.querySelectorAll('[data-st-search]').forEach(n => { n.removeAttribute('data-st-search'); n.removeAttribute('data-st-open') })
    })
  }
}
