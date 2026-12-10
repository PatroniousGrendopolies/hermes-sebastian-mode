/**
 * Bot Name Pill — Grokbot-style header for chat panes.
 *
 * In the zone showing a chat, the tab strip ("HERMES DEV  +") is hidden and a
 * frosted pill with the bot's avatar and name floats centred at the top
 * instead. Every other zone (browser/preview, sidebars, terminal) keeps its
 * own tabs on its side of the divider. Cosmetic only: tabs still exist, so
 * ⌘1…⌘9, ⌘W and the sidebar keep working.
 */
const STYLE_ID = 'hermes-bot-name-pill-style'
const MARK = 'data-hbn-chat'
const THREAD = "[data-slot='aui_thread-viewport']"

const STYLE_CSS = `
/* Jobs pane, calmer: no second bot face, one rounded box holding a plain list,
   no cron badge (the 'Next: in 2 hr.' line already says when), and wider by default. */
[data-hbn-jobs] :is(svg[data-bot-face], img:not([src^='data:image/jpeg'])):not(.hbn-bar *) { display: none !important; } /* jpeg = live Screen preview: keep it */
[data-hbn-jobs] .grid.gap-1\\.5.px-2\\.5.py-2:has(> .group.grid) {
  gap: 0 !important; margin: 8px 10px !important; padding: 2px 0 !important;
  border: 1px solid var(--ui-stroke-secondary, rgba(128,128,128,.25)); border-radius: 14px !important; overflow: hidden;
}
[data-hbn-jobs] .group.grid.border { border: 0 !important; border-radius: 0 !important; padding: 10px 12px !important; background: transparent !important; }
[data-hbn-jobs] .group.grid.border:hover { background: color-mix(in srgb, currentColor 5%, transparent) !important; }
[data-hbn-jobs] span.rounded-full.border:has(.codicon-calendar) { display: none !important; }
[data-hbn-jobs] { min-width: 380px !important; }

/* The jobs pane already has our bot header: drop the pane's own face + name/handle
   line so 'Hermes Dev' isn't said twice; keep 'Scheduled jobs' and its '+'. */
[data-hbn-jobs] .flex.items-center.pt-3.pb-2 > svg[data-bot-face],
[data-hbn-jobs] .flex.items-center.pt-3.pb-2 > img,
[data-hbn-jobs] .flex.items-center.pt-3.pb-2 > .min-w-0.flex-1 > div:first-child:not(:last-child) { display: none !important; }
[data-hbn-jobs] .flex.items-center.pt-3.pb-2 > .min-w-0.flex-1 > div:last-child { font-size: 12px !important; font-weight: 600; color: var(--ui-text-secondary, inherit) !important; }

[${MARK}] > [data-panel-header] :is([data-zone-tabstrip], [data-panel-page-header], [data-slot='compact-tab-picker']) {
  opacity: 0 !important; pointer-events: none !important;
}
/* The header is now just a drag strip that blends into the chat; it sits above the
   chat body so the pill can hang over the top of the conversation. */
[${MARK}] > [data-panel-header] {
  background: var(--ui-editor-surface-background) !important;
  box-shadow: none !important; border-bottom: 0 !important;
  overflow: visible !important; z-index: 30 !important;
}
.hbn-pill {
  position: absolute; left: 50%; top: 10px; transform: translateX(-50%); z-index: 30;
  display: inline-flex; align-items: center; gap: 10px; max-width: min(70%, 380px);
  height: 42px; padding: 0 20px 0 6px; border-radius: 999px;
  background: color-mix(in srgb, var(--ui-editor-surface-background, #fff) 72%, transparent);
  -webkit-backdrop-filter: saturate(1.8) blur(18px); backdrop-filter: saturate(1.8) blur(18px);
  border: 1px solid color-mix(in srgb, var(--foreground, #161616) 8%, transparent);
  box-shadow: 0 6px 24px rgba(0, 0, 0, .10), 0 1px 3px rgba(0, 0, 0, .08);
  color: var(--foreground, #161616); font-size: 15px; font-weight: 600; line-height: 1;
  pointer-events: auto; user-select: none; white-space: nowrap; cursor: pointer; -webkit-app-region: no-drag;
  transition: background .15s ease, box-shadow .15s ease;
}
.hbn-pill:hover { background: color-mix(in srgb, var(--ui-editor-surface-background, #fff) 55%, var(--foreground, #161616) 9%); box-shadow: 0 6px 24px rgba(0, 0, 0, .14), 0 1px 3px rgba(0, 0, 0, .10); }
.hbn-pill:focus-visible { outline: 2px solid var(--ui-accent, currentColor); outline-offset: 2px; }
.hbn-hint { flex: none; font-size: 13px; opacity: .65; margin-left: -2px; display: inline-block; transition: transform .18s ease; }
.hbn-pill[aria-expanded="true"] .hbn-hint { transform: rotate(180deg); opacity: .9; }
.hbn-pill[aria-expanded="true"] { box-shadow: 0 0 0 2px color-mix(in srgb, var(--foreground, #161616) 55%, transparent), 0 6px 24px rgba(0, 0, 0, .10); }
.hbn-pill.hbn-noface { padding-left: 20px; }

/* Nodes built by a stale copy of this plugin (older builds kept running after a reload and
   fought the new one over the header, which made the panel shake): never shown. The live
   classes are .hbn-bar and .hbn-about. */
.hbn-side-head, .hbn-prof { display: none !important; }

/* ── Bot sidebar: the Scheduled jobs pane, opened from the pill instead of its right-edge tab ── */
[data-hbn-hidetrack] { display: none !important; }
[data-hbn-jobs] > [data-panel-header] > :not(.hbn-bar) { opacity: 0 !important; pointer-events: none !important; }
[data-hbn-jobs] > [data-panel-header] { position: relative !important; min-height: 48px !important; }
[data-hbn-jobs] > [data-panel-header] > .hbn-bar { position: absolute; inset: 0; z-index: 5; background: var(--ui-sidebar-surface-background, var(--ui-editor-surface-background)); }
[data-hbn-jobs] { animation: hbn-slide .22s ease-out; }
@keyframes hbn-slide { from { transform: translateX(28px); opacity: 0; } to { transform: none; opacity: 1; } }
@media (prefers-reduced-motion: reduce) { [data-hbn-jobs] { animation: none; } }
.hbn-bar {
  display: flex; align-items: center; gap: 10px; flex: none; padding: 8px 10px 8px 14px; min-height: 48px;
  border-bottom: 1px solid color-mix(in srgb, var(--foreground, #161616) 10%, transparent);
  background: var(--ui-sidebar-surface-background, transparent); color: var(--foreground, #161616);
}
.hbn-bar .hbn-face { width: 28px; height: 28px; }
.hbn-bar .hbn-face > *, .hbn-bar .hbn-face svg, .hbn-bar .hbn-face img { width: 28px !important; height: 28px !important; }
.hbn-side-title { flex: 1 1 auto; min-width: 0; font-size: 14px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hbn-side-close {
  flex: none; width: 26px; height: 26px; border-radius: 50%; border: 0; cursor: pointer; font: inherit; font-size: 15px; line-height: 1;
  background: transparent; color: inherit; opacity: .7; -webkit-app-region: no-drag;
}
.hbn-side-close:hover, .hbn-side-close:focus-visible { background: color-mix(in srgb, var(--foreground, #161616) 12%, transparent); opacity: 1; }
.hbn-face { width: 30px; height: 30px; flex: none; border-radius: 50%; overflow: hidden; display: inline-block; }
.hbn-face > *, .hbn-face svg, .hbn-face img { width: 30px !important; height: 30px !important; display: block; }
.hbn-name { overflow: hidden; text-overflow: ellipsis; }

/* ── Bot profile sections (Personality, Connectors) above the jobs list, one scrolling column ── */
[data-hbn-col] { overflow-y: auto !important; overscroll-behavior: contain; }
[data-hbn-col] > * { flex-shrink: 0 !important; }
[data-hbn-col] .min-h-0.flex-1.overflow-y-auto { overflow: visible !important; flex: none !important; }
.hbn-side-who { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.hbn-side-who .hbn-side-title { flex: none; }
.hbn-side-sub { font-size: 12px; font-weight: 400; color: var(--ui-text-secondary, color-mix(in srgb, currentColor 60%, transparent)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hbn-about { padding: 6px 0 2px; font: 13px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif; color: var(--foreground, #161616); }
.hbn-sec-title { margin: 10px 14px 4px; font-size: 12px; font-weight: 600; color: var(--ui-text-secondary, color-mix(in srgb, currentColor 60%, transparent)); }
.hbn-box { margin: 0 10px; border: 1px solid var(--ui-stroke-secondary, rgba(128,128,128,.25)); border-radius: 14px; overflow: hidden; }
.hbn-soul { padding: 10px 12px; }
.hbn-soul-text { position: relative; overflow: hidden; word-break: break-word; }
.hbn-soul[data-collapsed='true'] .hbn-soul-text { max-height: calc(1.45em * 8); }
.hbn-soul[data-collapsed='true'] .hbn-soul-text::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 2.6em; background: linear-gradient(to bottom, transparent, var(--ui-sidebar-surface-background, var(--ui-editor-surface-background, #fff))); pointer-events: none; }
.hbn-soul-text p { margin: 0 0 .5em; }
.hbn-soul-text h1, .hbn-soul-text h2, .hbn-soul-text h3, .hbn-soul-text h4 { margin: .6em 0 .25em; font-size: 13px; font-weight: 700; line-height: 1.4; }
.hbn-soul-text h1:first-child { margin-top: 0; font-size: 14px; }
.hbn-soul-text ul, .hbn-soul-text ol { margin: 0 0 .5em; padding-left: 1.3em; }
.hbn-soul-text li { margin: 0 0 .15em; }
.hbn-soul-text code { font-family: inherit; background: color-mix(in srgb, currentColor 8%, transparent); border-radius: 5px; padding: 0 4px; }
.hbn-more { margin-top: 6px; padding: 2px 0; border: 0; background: none; font: inherit; font-size: 12px; font-weight: 600; color: inherit; opacity: .75; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.hbn-more:hover, .hbn-more:focus-visible { opacity: 1; }
.hbn-row { display: flex; align-items: baseline; gap: 8px; padding: 8px 12px; }
.hbn-row + .hbn-row { padding-top: 0; }
.hbn-row-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hbn-row-kind { flex: none; font-size: 12px; color: var(--ui-text-secondary, color-mix(in srgb, currentColor 60%, transparent)); }
.hbn-row-state { flex: none; font-size: 12px; font-weight: 600; min-width: 70px; text-align: right; }
.hbn-row-state[data-s='off'] { font-weight: 400; opacity: .65; }
.hbn-row-state[data-s='needs'] { text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 3px; }
.hbn-muted { padding: 10px 12px; font-size: 12px; color: var(--ui-text-secondary, color-mix(in srgb, currentColor 60%, transparent)); }
.hbn-loading { animation: hbn-pulse 1.2s ease-in-out infinite; }
@keyframes hbn-pulse { 50% { opacity: .45; } }
@media (prefers-reduced-motion: reduce) { .hbn-loading { animation: none; } }
`

// Bot faces by name. The roster rows unmount (or render a different, generic face) while the
// left sidebar is closed, so remember each bot's real face while its row is visible and reuse
// it; never borrow the "active"/"picked" row's face unless that row IS this bot (Nov 30: the
// pill showed a generic robot instead of Chief Of Staff's droplet with the sidebar closed).
const FACE_CACHE = new Map()
function rowName(r) {
  return (r.querySelector('span.font-medium')?.textContent || r.textContent || '').trim().toLowerCase()
}
function avatarFor(name) {
  const n = name.trim().toLowerCase()
  const rows = [...document.querySelectorAll('[data-roster-key]')]
  const row = rows.find(r => rowName(r) === n) || rows.find(r => rowName(r).startsWith(n))
  const face = row?.querySelector('svg[data-bot-face], img, svg')
  const visible = !!(row && row.getClientRects().length && row.getBoundingClientRect().width > 40)
  if (face && visible) { FACE_CACHE.set(n, face.cloneNode(true)); return face }
  return FACE_CACHE.get(n) || face || null
}
function faceSig(face) {
  const h = (face?.outerHTML || '')
  let x = 0
  for (let i = 0; i < h.length; i++) x = (x * 31 + h.charCodeAt(i)) | 0
  return face ? 'f' + x : ''
}

// A zone is a chat zone when an element carrying its id holds a chat thread:
// the workspace chat renders inline in a sibling body block with the same
// data-tree-group (data-composer-owner), other panes in [data-pane-host]s.
function chatHost(zoneId) {
  return [...document.querySelectorAll(`[data-tree-group="${CSS.escape(zoneId)}"]`)]
    .find(h => h.getAttribute('aria-hidden') !== 'true' && h.querySelector(THREAD)) || null
}


// ── Scheduled jobs sidebar ──────────────────────────────────────────────────
// Desktop's hermes-bots plugin registers the per-bot cron pane ("routines") as a
// collapsible right-edge zone. We don't touch its content: we hide its rail tab,
// and the pill opens (clicks the rail, i.e. Desktop's own restore) or closes (clicks
// the zone's own Minimize chevron) it.
const JOBS_TAB = '[data-tree-tab$=":routines"]'
const jobs = {
  initial: false,
  tab() { return document.querySelector(JOBS_TAB) },
  isOpen() { const t = this.tab(); return !!t && !t.hasAttribute('data-vertical') },
  zone() { return this.tab()?.closest('[data-tree-group]') || null },
  railOf(tab) { return tab?.closest('[role="tablist"]')?.parentElement || null },
  open() {
    const t = this.tab()
    if (!t || this.isOpen()) return
    const rail = this.railOf(t)
    ;(rail || t).click()
  },
  close() {
    const z = this.zone()
    if (!z || !this.isOpen()) return
    const header = z.querySelector(':scope > [data-panel-header]') || z.querySelector('[data-panel-header]')
    const btn = [...(header || z).querySelectorAll('button[aria-label]')].find(b => /^(minimi[sz]e|hide|collapse)$/i.test(b.getAttribute('aria-label') || ''))
    btn?.click()
  },
  toggle() { this.isOpen() ? this.close() : this.open() }
}

// ── Bot profile data (read-only) ─────────────────────────────────────────────
// Every call is routed to the bot's OWN gateway/profile the way Desktop does it: the roster key
// is `<connectionId|legacy>::<profile>`, so { connectionId (unless legacy), profile, path } goes
// through window.hermesDesktop.api. Cached per bot for 60s.
const TTL = 60000
const store = { data: new Map(), ui: new Map(), conns: null, kick: () => {} }

function activeRow(name) {
  return document.querySelector('[data-roster-key][class*="ui-row-active-background"]') ||
    document.querySelector('[data-roster-key][data-hbsc-picked]') ||
    [...document.querySelectorAll('[data-roster-key]')].find(r => (r.textContent || '').trim().toLowerCase().startsWith((name || '').trim().toLowerCase())) || null
}
// The active roster row is found by a class/attribute that can blink off for a frame (remote
// gateways drop Desktop's active class; the picked ring is re-set by another plugin). Remember the
// last identity per bot name so the header subtitle never flips (that flip made the panel jitter).
const idCache = new Map()
function botIdentity(name) {
  const k = (name || '').trim().toLowerCase()
  const key = activeRow(name)?.getAttribute('data-roster-key') || ''
  const i = key.indexOf('::')
  if (i < 0) return idCache.get(k) || null
  const cid = key.slice(0, i), profile = key.slice(i + 2)
  const id = { key, profile, cid: cid && cid !== 'legacy' ? cid : '' }
  if (k) idCache.set(k, id)
  return id
}
function route(id, path) {
  return { ...(id.cid ? { connectionId: id.cid } : {}), profile: id.profile, path }
}
const labelCache = new Map()
function gatewayLabel(id) {
  const got = gatewayLabelRaw(id)
  if (got !== 'This gateway' && got !== id.cid) labelCache.set(id.key, got)
  return labelCache.get(id.key) || got
}
function gatewayLabelRaw(id) {
  const list = store.conns?.connections || []
  const c = id.cid ? list.find(x => x.id === id.cid) : list.find(x => x.id === store.conns?.primary)
  return c?.label || (id.cid ? id.cid : 'This gateway')
}
function loadConns() {
  if (store.conns !== null || !window.hermesDesktop?.connections?.list) return
  store.conns = {}
  Promise.resolve(window.hermesDesktop.connections.list())
    .then(r => { store.conns = r?.registry || r || {}; store.kick() })
    .catch(() => {})
}
function ensureData(id) {
  let e = store.data.get(id.key)
  if (e && Date.now() - e.at < TTL) return e
  if (e?.busy) return e
  const fresh = !e
  e = e || { soul: { s: 'loading' }, mcp: { s: 'loading' }, plat: { s: 'loading' }, tools: { s: 'loading' } }
  e.at = Date.now(); e.busy = 4
  store.data.set(id.key, e)
  const api = window.hermesDesktop?.api
  const run = (slot, path, pick) => {
    const done = () => { if (--e.busy <= 0) e.busy = 0; store.kick() }
    if (!api) { e[slot] = { s: 'na' }; return done() }
    Promise.resolve().then(() => api(route(id, path)))
      .then(r => { const v = pick(r); e[slot] = v === undefined ? { s: 'na' } : { s: 'ok', v } })
      .catch(() => { if (fresh || e[slot].s !== 'ok') e[slot] = { s: 'na' } })
      .then(done)
  }
  const n = encodeURIComponent(id.profile)
  run('soul', `/api/profiles/${n}/soul`, r => typeof r?.content === 'string' ? { text: r.content, exists: r.exists !== false } : undefined)
  run('mcp', '/api/mcp/servers', r => Array.isArray(r?.servers) ? r.servers : undefined)
  run('plat', '/api/messaging/platforms', r => Array.isArray(r?.platforms) ? r.platforms : undefined)
  run('tools', '/api/tools/toolsets', r => Array.isArray(r) ? r : Array.isArray(r?.toolsets) ? r.toolsets : undefined)
  return e
}

function inlineNodes(text) {
  const out = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0, m
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(document.createTextNode(text.slice(last, m.index)))
    const tok = m[0]
    const el = document.createElement(tok[0] === '`' ? 'code' : 'strong')
    el.textContent = tok.replace(/^(\*\*|`)|(\*\*|`)$/g, '')
    out.push(el)
    last = m.index + tok.length
  }
  if (last < text.length) out.push(document.createTextNode(text.slice(last)))
  return out
}
// Small markdown subset: headings, bullets, numbered lists, **bold**, `code`, paragraphs. Text only (no innerHTML).
function renderMarkdown(src) {
  const root = document.createElement('div')
  let para = [], list = null
  const flushPara = () => { if (para.length) { const p = document.createElement('p'); inlineNodes(para.join(' ')).forEach(n => p.appendChild(n)); root.appendChild(p); para = [] } }
  const flushList = () => { list = null }
  for (const raw of String(src).replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd()
    let m
    if (!line.trim()) { flushPara(); flushList(); continue }
    if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
      flushPara(); flushList()
      const h = document.createElement('h' + Math.min(4, m[1].length)); inlineNodes(m[2]).forEach(n => h.appendChild(n)); root.appendChild(h); continue
    }
    if ((m = /^\s*([-*•]|\d+[.)])\s+(.*)$/.exec(line))) {
      flushPara()
      const tag = /\d/.test(m[1]) ? 'ol' : 'ul'
      if (!list || list.tagName.toLowerCase() !== tag) { list = document.createElement(tag); root.appendChild(list) }
      const li = document.createElement('li'); inlineNodes(m[2]).forEach(n => li.appendChild(n)); list.appendChild(li); continue
    }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) { flushPara(); flushList(); continue }
    flushList(); para.push(line.trim())
  }
  flushPara()
  return root
}

const PLATFORM_ERR = /unpaired|login|log in|auth|token|credential|pair|not configured|expired/i
function platformStatus(p) {
  const bad = `${p.error_code || ''} ${p.error_message || ''}`
  if (p.enabled && (PLATFORM_ERR.test(bad) || !p.configured)) return ['Needs login', 'needs']
  if (p.state === 'connected') return ['Connected', 'on']
  if (p.enabled && /connecting|starting|retry|reconnect/i.test(p.state || '')) return ['Starting', 'on']
  if (p.enabled && /fatal|error|failed/i.test(`${p.state || ''} ${p.error_code || ''}`)) return ['Error', 'needs']
  if (p.enabled && p.gateway_running) return ['On', 'on']
  return ['Off', 'off']
}

function el(tag, cls, text) {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text != null) n.textContent = text
  return n
}
function row(name, kind, word, s) {
  const r = el('div', 'hbn-row')
  r.appendChild(el('span', 'hbn-row-name', name))
  if (kind) r.appendChild(el('span', 'hbn-row-kind', kind))
  const st = el('span', 'hbn-row-state', word)
  st.dataset.s = s
  r.appendChild(st)
  return r
}
function note(text, loading) {
  return el('div', 'hbn-muted' + (loading ? ' hbn-loading' : ''), text)
}

function buildProfile(id, e) {
  const frag = document.createDocumentFragment()
  // 1) Personality
  frag.appendChild(el('div', 'hbn-sec-title', 'Personality'))
  const soulBox = el('div', 'hbn-box')
  const so = e.soul
  if (so.s === 'loading') soulBox.appendChild(note('Loading…', true))
  else if (so.s !== 'ok') soulBox.appendChild(note('Not available'))
  else if (!so.v.exists || !so.v.text.trim()) soulBox.appendChild(note('No personality file yet.'))
  else {
    const open = !!store.ui.get(id.key)?.soulOpen
    const wrap = el('div', 'hbn-soul')
    wrap.dataset.collapsed = String(!open)
    const body = el('div', 'hbn-soul-text')
    body.appendChild(renderMarkdown(so.v.text))
    wrap.appendChild(body)
    const more = el('button', 'hbn-more', open ? 'Show less' : 'Show more')
    more.type = 'button'
    more.hidden = true
    more.setAttribute('aria-expanded', String(open))
    more.addEventListener('click', ev => {
      ev.stopPropagation()
      const u = store.ui.get(id.key) || {}
      u.soulOpen = !u.soulOpen
      store.ui.set(id.key, u)
      store.kick()
    })
    wrap.appendChild(more)
    soulBox.appendChild(wrap)
    // Needs layout to know whether the text really overflows eight lines.
    requestAnimationFrame(() => {
      if (!wrap.isConnected) return
      const lh = parseFloat(getComputedStyle(body).lineHeight) || 19
      const full = body.scrollHeight
      more.hidden = !(open || full > lh * 8.6)
      if (more.hidden) wrap.dataset.collapsed = 'false'
    })
  }
  frag.appendChild(soulBox)

  // 2) Connectors
  frag.appendChild(el('div', 'hbn-sec-title', 'Connectors'))
  const box = el('div', 'hbn-box')
  const rows = []
  if (e.plat.s === 'ok') for (const p of e.plat.v) {
    if (!p.enabled && !p.configured) continue
    const [w, s] = platformStatus(p)
    rows.push(row(p.name || p.id, 'Channel', w, s))
  }
  if (e.mcp.s === 'ok') for (const m of e.mcp.v) rows.push(row(m.name, 'MCP', m.enabled === false ? 'Off' : 'On', m.enabled === false ? 'off' : 'on'))
  if (e.tools.s === 'ok') {
    const on = e.tools.v.filter(t => t.enabled).length
    rows.push(row('Toolsets', '', `${on} of ${e.tools.v.length} on`, on ? 'on' : 'off'))
  }
  const pending = [e.plat, e.mcp, e.tools].some(x => x.s === 'loading')
  const missing = [['channels', e.plat], ['MCP servers', e.mcp], ['toolsets', e.tools]].filter(([, x]) => x.s === 'na').map(([n]) => n)
  rows.forEach(r => box.appendChild(r))
  if (!rows.length) box.appendChild(note(pending ? 'Loading…' : 'Not available', pending))
  else if (pending) box.appendChild(note('Loading more…', true))
  if (rows.length && missing.length) box.appendChild(note(`Not available: ${missing.join(', ')}`))
  frag.appendChild(box)

  // 3) Scheduled jobs: Desktop's own list follows, under its own "Scheduled jobs" title.
  return frag
}

function renderProfile(root, id, e) {
  const sig = JSON.stringify([id.key, e.soul, e.mcp, e.plat, e.tools, !!store.ui.get(id.key)?.soulOpen])
  let box = root.querySelector(':scope > .hbn-about')
  if (box && box.dataset.sig === sig) return
  if (!box) { box = el('div', 'hbn-about'); root.insertBefore(box, root.firstChild) }
  box.dataset.sig = sig
  box.replaceChildren(buildProfile(id, e))
}

function syncExpanded(pill) {
  const v = String(jobs.isOpen())
  if (pill.getAttribute('aria-expanded') !== v) pill.setAttribute('aria-expanded', v)
}

function currentBotName() {
  const pill = document.querySelector('.hbn-pill .hbn-name')
  return pill?.textContent?.trim() || ''
}

function decorateJobs() {
  const tab = jobs.tab()
  const open = jobs.isOpen()
  const trackOf = el => { for (let n = el; n?.parentElement; n = n.parentElement) if (n.parentElement.hasAttribute('data-tree-split')) return n; return null }
  // 1) collapsed: hide the rail (and its 28px track) so there is no "Scheduled jobs" tab on the right edge.
  const hideTrack = tab && !open ? trackOf(jobs.railOf(tab)) : null
  for (const n of document.querySelectorAll('[data-hbn-hidetrack]')) if (n !== hideTrack) n.removeAttribute('data-hbn-hidetrack')
  if (hideTrack && !hideTrack.hasAttribute('data-hbn-hidetrack')) hideTrack.setAttribute('data-hbn-hidetrack', '')
  // A layout restored with the pane already open: start closed, once.
  if (tab && !jobs.initial) {
    jobs.initial = true
    if (open) { setTimeout(() => jobs.close(), 0); return }
  }
  // 2) expanded: our own header above the pane.
  const zone = open ? jobs.zone() : null
  for (const z of document.querySelectorAll('[data-hbn-jobs]')) if (z !== zone) { z.removeAttribute('data-hbn-jobs'); z.querySelectorAll(':scope > .hbn-bar, :scope > [data-panel-header] > .hbn-bar').forEach(h => h.remove()) }
  if (!zone) document.querySelectorAll('[data-hbn-col]').forEach(c => { c.removeAttribute('data-hbn-col'); c.querySelectorAll(':scope > .hbn-about').forEach(n => n.remove()) })
  for (const p of document.querySelectorAll('.hbn-pill')) syncExpanded(p)
  if (!zone) return
  if (!zone.hasAttribute('data-hbn-jobs')) zone.setAttribute('data-hbn-jobs', '')
  const name = currentBotName()
  const id = botIdentity(name)
  loadConns()
  const sub = id ? `@${id.profile} · ${gatewayLabel(id)}` : ''
  // The head lives INSIDE Desktop's own panel header (appended last, overlaid on it), like the pill.
  const ph = zone.querySelector(':scope > [data-panel-header]')
  zone.querySelectorAll(':scope > .hbn-bar').forEach(h => h.remove())
  let head = ph?.querySelector(':scope > .hbn-bar') || null
  const sig = `${name}|${sub}`
  if (!head || head.dataset.sig !== sig) {
    head?.remove()
    head = document.createElement('div')
    head.className = 'hbn-bar'
    head.dataset.sig = sig
    head.setAttribute('role', 'heading')
    head.setAttribute('aria-level', '2')
    const pillFace = document.querySelector('.hbn-pill .hbn-face')
    if (pillFace) head.appendChild(pillFace.cloneNode(true))
    const who = document.createElement('div')
    who.className = 'hbn-side-who'
    const title = document.createElement('span')
    title.className = 'hbn-side-title'
    title.textContent = name || 'Bot'
    who.appendChild(title)
    if (sub) { const s2 = document.createElement('span'); s2.className = 'hbn-side-sub'; s2.textContent = sub; who.appendChild(s2) }
    head.appendChild(who)
    const x = document.createElement('button')
    x.type = 'button'
    x.className = 'hbn-side-close'
    x.setAttribute('aria-label', 'Close bot sidebar')
    x.textContent = '✕'
    x.addEventListener('click', e => { e.stopPropagation(); jobs.close() })
    head.appendChild(x)
    if (ph) ph.appendChild(head); else zone.insertBefore(head, zone.firstChild)
  }
  // Profile sections go first inside Desktop's own jobs pane, which then scrolls as one column.
  const titleRow = zone.querySelector('.flex.items-center.pt-3.pb-2')
  const col = titleRow?.parentElement
  for (const c of document.querySelectorAll('[data-hbn-col]')) if (c !== col) { c.removeAttribute('data-hbn-col'); c.querySelectorAll(':scope > .hbn-about').forEach(n => n.remove()) }
  if (col && id) {
    col.setAttribute('data-hbn-col', '')
    renderProfile(col, id, ensureData(id))
  }
}

function decorateZone(zone) {
  const zoneId = zone.getAttribute('data-tree-group')
  const header = zone.querySelector('[data-panel-header]')
  // A plugin workspace tab (e.g. a bot's Screen) is in front: keep the real tab strip so its
  // close X and the way back to the chat stay visible.
  const front = zone.querySelector("[data-tree-tab][aria-selected='true']")
  const workspaceInFront = /^plugin-workspace:/.test(front?.getAttribute('data-tree-tab') || '')
  const isChat = !workspaceInFront && !!(header && header.closest('[data-tree-group]') === zone && chatHost(zoneId))
  let pill = header?.querySelector('.hbn-pill')
  if (!isChat) {
    zone.removeAttribute(MARK)
    pill?.remove()
    return
  }
  zone.setAttribute(MARK, '')
  const tab = zone.querySelector("[data-tree-tab][aria-selected='true']") || zone.querySelector('[data-tree-tab]')
  const name = (tab?.getAttribute('aria-label') || tab?.textContent || '').trim()
  const face = name ? avatarFor(name) : null
  const sig = `${name}|${faceSig(face)}`
  if (pill && pill.dataset.sig === sig) { syncExpanded(pill); return }
  pill?.remove()
  if (!name) return
  pill = document.createElement('div')
  pill.className = 'hbn-pill' + (face ? '' : ' hbn-noface')
  pill.dataset.sig = sig
  pill.setAttribute('role', 'button')
  pill.setAttribute('tabindex', '0')
  pill.setAttribute('aria-label', `${name}: bot profile sidebar`)
  pill.setAttribute('aria-expanded', String(jobs.isOpen()))
  if (face) {
    const holder = document.createElement('span')
    holder.className = 'hbn-face'
    holder.appendChild(face.cloneNode(true))
    pill.appendChild(holder)
  }
  const label = document.createElement('span')
  label.className = 'hbn-name'
  label.textContent = name
  pill.appendChild(label)
  const hint = document.createElement('span')
  hint.className = 'hbn-hint'
  hint.setAttribute('aria-hidden', 'true')
  hint.textContent = '▾'
  pill.appendChild(hint)
  header.appendChild(pill)
}

function decorate() {
  for (const zone of document.querySelectorAll('[data-tree-group]:not([data-pane-host])')) decorateZone(zone)
  decorateJobs()
}

// One-shot layout report in Desktop's log (desktop.log), so the layout can be
// checked without a DevTools port on packaged builds.
function report() {
  const short = el => el ? `${el.tagName.toLowerCase()}${[...el.attributes].filter(a => a.name.startsWith('data-') || a.name.startsWith('aria-')).map(a => `[${a.name}=${String(a.value).slice(0, 30)}]`).join('')}` : 'none'
  const zones = [...document.querySelectorAll('[data-tree-group]:not([data-pane-host])')].map(z => ({
    zone: short(z),
    header: !!z.querySelector('[data-panel-header]'),
    tabs: [...z.querySelectorAll('[data-tree-tab]')].map(short).slice(0, 4),
    hosts: [...document.querySelectorAll(`[data-pane-host][data-tree-group="${CSS.escape(z.getAttribute('data-tree-group'))}"]`)].map(h => short(h) + (h.querySelector(THREAD) ? ' THREAD' : '')),
    marked: z.hasAttribute(MARK)
  }))
  console.error('[bot-name-pill] layout (info, not an error) ' + JSON.stringify({
    threads: document.querySelectorAll(THREAD).length,
    threadHosts: [...document.querySelectorAll(THREAD)].map(t => short(t.closest('[data-pane-host]'))),
    zones,
    pills: document.querySelectorAll('.hbn-pill').length
  }))
}

// One line in desktop.log each time the bot panel opens (first three opens per load): how many
// distinct vertical positions the panel body took in 3 s (1 = steady) and whether a stale copy
// of this plugin is still inserting its own header (stale > 0: quit and reopen Desktop).
function panelCheck(zone, live) {
  if (!zone) return
  let ours = 0, stale = 0, frames = 0
  const tops = new Set()
  const has = (n, c) => n.nodeType === 1 && n.classList?.contains(c)
  const mo = new MutationObserver(ms => {
    for (const m of ms) for (const n of [...m.addedNodes, ...m.removedNodes]) {
      if (has(n, 'hbn-bar') || has(n, 'hbn-about')) ours++
      else if (has(n, 'hbn-side-head') || has(n, 'hbn-prof')) stale++
    }
  })
  mo.observe(zone, { subtree: true, childList: true })
  const t0 = performance.now()
  const tick = () => {
    if (!zone.isConnected || !live() || performance.now() - t0 > 3000) {
      mo.disconnect()
      console.error('[bot-name-pill] panel check (info, not an error) ' + JSON.stringify({ frames, bodyTops: [...tops].slice(0, 6), ours, stale, bars: zone.querySelectorAll('.hbn-bar').length }))
      return
    }
    const body = zone.querySelector(':scope > [data-zone-body]') || zone.querySelector('[data-hbn-col]')
    if (body) tops.add(Math.round(body.getBoundingClientRect().top * 10) / 10)
    frames++
    requestAnimationFrame(tick)
  }
  // Skip the slide-in animation (220 ms), then sample.
  setTimeout(() => requestAnimationFrame(tick), 400)
}

export default {
  id: 'bot-name-pill',
  name: 'Bot Name Pill',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = STYLE_CSS
    document.head.appendChild(style)

    // Only ONE copy of this plugin may ever touch the page. A frame callback that was already
    // queued when the plugin was reloaded used to run after dispose and re-arm the observer, so
    // the old build lived on and rebuilt the side header every frame against the new one.
    const gen = (window.__hbnGen = (window.__hbnGen || 0) + 1)
    let alive = true, queued = false, frame = 0, wasOpen = false, checks = 0
    const live = () => alive && window.__hbnGen === gen
    const observer = new MutationObserver(() => schedule())
    const watch = () => observer.observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'aria-label', 'data-tree-group', 'class', 'data-vertical']
    })
    const stop = () => { alive = false; queued = false; observer.disconnect(); cancelAnimationFrame(frame); store.kick = () => {} }
    const run = () => {
      queued = false
      if (!live()) { stop(); return }
      observer.disconnect()
      decorate()
      const open = jobs.isOpen()
      if (open && !wasOpen && checks < 3) { checks++; panelCheck(jobs.zone(), live) }
      wasOpen = open
      watch()
    }
    function schedule() {
      if (queued) return
      if (!live()) { stop(); return }
      queued = true
      frame = requestAnimationFrame(run)
    }
    store.kick = schedule
    decorate()
    watch()
    const reportTimer = setTimeout(() => { if (live()) report() }, 4000)

    const onClick = e => {
      const pill = e.target?.closest?.('.hbn-pill')
      if (!pill) return
      e.preventDefault(); e.stopPropagation()
      jobs.toggle()
      schedule()
    }
    const onKey = e => {
      const pill = e.target?.closest?.('.hbn-pill')
      if (pill && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); jobs.toggle(); return }
      if (e.key !== 'Escape' || e.defaultPrevented || !jobs.isOpen()) return
      if (document.querySelector('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]')) return
      const a = document.activeElement
      const zone = jobs.zone()
      const typing = a && a !== document.body && !zone?.contains(a) && a.closest?.("input, textarea, [contenteditable], [data-slot='composer-rich-input']")
      if (typing) return // leave Escape to the composer (stop / clear); click the pill or ✕ instead
      jobs.close()
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('keydown', onKey, true)

    ctx.onDispose(() => {
      stop()
      clearTimeout(reportTimer)
      style.remove()
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('keydown', onKey, true)
      document.querySelectorAll('.hbn-pill, .hbn-bar, .hbn-about, .hbn-side-head, .hbn-prof').forEach(el => el.remove())
      document.querySelectorAll('[data-hbn-hidetrack]').forEach(el => el.removeAttribute('data-hbn-hidetrack'))
      document.querySelectorAll('[data-hbn-jobs]').forEach(el => el.removeAttribute('data-hbn-jobs'))
      document.querySelectorAll('[data-hbn-col]').forEach(el => el.removeAttribute('data-hbn-col'))
      document.querySelectorAll(`[${MARK}]`).forEach(el => el.removeAttribute(MARK))
    })
  }
}
