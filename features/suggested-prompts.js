/**
 * Suggested Prompts — a row of rounded suggestion pills above the composer, per bot.
 *
 * Mounts in Desktop's official `composer.top` slot (banner strip above the input), so no DOM
 * injection into React-owned markup. The row shows only when the open chat's bot matches a
 * PROMPTS entry (display name, plus an optional gateway/connection check), so other bots
 * never get it. The default entry below is an example; replace it with your own bot. Add another bot by adding another key to PROMPTS.
 *
 * Actions:  { send: text }                       → sent as a normal user message
 *           { prefill: text, select?: 'words' }  → put in the composer (not sent); caret at end, or
 *                                                  `select` highlighted so typing replaces it.
 * Sending/prefilling go through the app's own composer bus (host.composer.submit / setDraft); if a
 * build lacks it, the plugin falls back to the real composer DOM (execCommand insertText + the
 * real Send button), so the message still appears as a normal user message.
 */
import { host } from '@hermes/plugin-sdk'
import { jsx } from 'react/jsx-runtime'

const STYLE_ID = 'hermes-suggested-prompts-style'

// ── Config: keyed by bot display name (case-insensitive) ────────────────────────────────────────
const PROMPTS = {
  'Example Bot': {
    // Optional: only on a matching gateway. Matched against the connection's registry row
    // (label/url/id) when it can be resolved; unresolved → name-only match. Remove to match by name only.
    connection: /example-gateway/i,
    chips: [
      { label: 'Cost a dish', prefill: 'Cost this dish for me: ' },
      { label: 'Spend by supplier', send: 'Where does our money go by supplier?' },
      { label: 'Spend on ingredients', send: 'Which ingredients did we spend the most on last quarter?' },
      { label: 'Track an ingredient cost', prefill: 'How has the price of chicken thigh moved?', select: 'chicken thigh' }
    ]
  }
}

const CSS = `
/* The slot row inside the composer is only an anchor (it tells us which composer and
   when to show). The chips render in .hsp-float: a bar ABOVE the chat bar, outside it. */
.hsp-row { display: none !important; }
[data-slot='composer-root'][data-hsp-space] { margin-top: 46px !important; }
.hsp-float { position: fixed; z-index: 40; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px;
  box-sizing: border-box; pointer-events: auto; }
.hsp-float[hidden] { display: none !important; }
.hsp-chip { all: unset; box-sizing: border-box; display: flex; align-items: center; justify-content: center; cursor: pointer;
  height: var(--hsp-h, 36px); padding: 0 16px; border-radius: var(--hsp-r, 18px);
  font: 400 13px/1.2 -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  text-transform: none; letter-spacing: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  user-select: none; -webkit-app-region: no-drag; color: var(--muted-foreground, #8a8a90);
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--foreground, #161616) 10%, transparent);
  transition: filter .15s ease, border-color .15s ease; }
.hsp-chip:hover { color: var(--foreground, #161616); background: color-mix(in srgb, var(--foreground, #161616) 5%, transparent); border-color: color-mix(in srgb, var(--foreground, #161616) 20%, transparent); }
.hsp-chip:active { filter: brightness(.95); }
.hsp-chip:focus-visible { outline: 2px solid var(--ui-accent, currentColor); outline-offset: 2px; }
`

// ── Detection ───────────────────────────────────────────────────────────────────────────────────
// Reuses bot-name-pill's name source (.hbn-pill .hbn-name), then the active/picked roster row,
// then the workspace tab label.
function activeRow() {
  return document.querySelector('[data-roster-key][class*="ui-row-active-background"]') ||
    document.querySelector('[data-roster-key][data-hbsc-picked]') || null
}
function botName() {
  const pill = document.querySelector('.hbn-pill .hbn-name')?.textContent?.trim()
  if (pill) return pill
  const row = activeRow()
  const n = row?.querySelector('.font-medium')?.textContent?.trim()
  if (n) return n
  return document.querySelector('[data-tree-tab="workspace"]')?.getAttribute('aria-label')?.trim() || ''
}
function configFor(name) {
  const n = name.trim().toLowerCase()
  const key = Object.keys(PROMPTS).find(k => k.toLowerCase() === n)
  return key ? PROMPTS[key] : null
}

let connCache = { at: 0, rows: null, pending: false }
function connectionRows() {
  const now = Date.now()
  if (!connCache.pending && (!connCache.rows || now - connCache.at > 60000) && typeof host?.connections === 'function') {
    connCache.pending = true
    Promise.resolve().then(() => host.connections()).then(
      rows => { connCache = { at: Date.now(), rows: Array.isArray(rows) ? rows : [], pending: false } },
      () => { connCache = { at: Date.now(), rows: [], pending: false } }
    )
  }
  return connCache.rows
}
// true = allowed, false = a different gateway. Unresolvable → allowed (name match only).
function connectionOk(cfg) {
  if (!cfg.connection) return true
  const key = activeRow()?.getAttribute('data-roster-key') || ''
  const connId = key.includes('::') ? key.split('::')[0] : ''
  if (!connId) return true
  const rows = connectionRows()
  const row = rows?.find(r => r && r.id === connId)
  if (!row) return true
  const { token, secret, ...safe } = row
  return cfg.connection.test(JSON.stringify(safe))
}
function configNow() {
  const cfg = configFor(botName())
  return cfg && connectionOk(cfg) ? cfg : null
}

// ── Composer access ─────────────────────────────────────────────────────────────────────────────
function composerRoot(from) {
  return from?.closest?.('[data-composer-target]') || document
}
function editor(from) {
  const root = composerRoot(from)
  return root.querySelector('[data-slot="composer-rich-input"]') ||
    document.querySelector('[data-slot="composer-rich-input"]')
}
function placeCaret(ed, sel) {
  const s = window.getSelection()
  const r = document.createRange()
  if (sel) {
    const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT)
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const i = t.data.indexOf(sel)
      if (i >= 0) { r.setStart(t, i); r.setEnd(t, i + sel.length); s.removeAllRanges(); s.addRange(r); return }
    }
  }
  r.selectNodeContents(ed); r.collapse(false)
  s.removeAllRanges(); s.addRange(r)
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }
function insertViaDom(ed, text) {
  ed.focus()
  const s = window.getSelection(); const r = document.createRange()
  r.selectNodeContents(ed); s.removeAllRanges(); s.addRange(r)
  if (!document.execCommand('insertText', false, text)) {
    ed.textContent = text
    ed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }))
  }
}
function clickSend(ed) {
  const root = ed.closest('[data-slot="composer-root"]') || ed.closest('[data-composer-target]') || document
  const btn = [...root.querySelectorAll('button[aria-label]')].find(b => /^send\b|^send message/i.test(b.getAttribute('aria-label') || '') && !b.disabled)
  if (btn) { btn.click(); return true }
  ed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }))
  return true
}

async function prefill(from, chip) {
  const ed = editor(from)
  let ok = false
  try { if (host?.composer?.setDraft) ok = await host.composer.setDraft(null, chip.prefill) } catch {}
  if (!ok && ed) { insertViaDom(ed, chip.prefill); ok = true }
  if (!ok) return
  await sleep(40)
  const e2 = editor(from)
  if (!e2) return
  e2.focus({ preventScroll: true })
  placeCaret(e2, chip.select)
}

async function send(from, chip) {
  try { if (host?.composer?.submit && host.composer.submit(null, chip.send) === true) return } catch {}
  const ed = editor(from)
  if (!ed) return
  insertViaDom(ed, chip.send)
  await sleep(30)
  clickSend(ed)
}

// ── Row ─────────────────────────────────────────────────────────────────────────────────────────
function buildRow(el, cfg) {
  el.textContent = ''
  for (const chip of cfg.chips) {
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'hsp-chip'; b.setAttribute('data-hsp-chip', chip.label)
    b.appendChild(document.createTextNode(chip.label))
    // Keep focus/selection where it is: no focus on mousedown.
    b.addEventListener('mousedown', e => e.preventDefault())
    b.addEventListener('click', e => { e.preventDefault(); chip.send != null ? send(el, chip) : prefill(el, chip) })
    el.appendChild(b)
  }
}

const mounted = new Set()
let floatEl = null
let floatSig = ''
let rafId = 0
function floatBar() {
  if (!floatEl || !floatEl.isConnected) {
    floatEl = document.createElement('div')
    floatEl.className = 'hsp-float'; floatEl.hidden = true
    floatEl.setAttribute('role', 'group'); floatEl.setAttribute('aria-label', 'Suggested questions')
    document.body.appendChild(floatEl)
  }
  return floatEl
}
function liveAnchor() {
  for (const el of mounted) {
    if (!el.isConnected) { mounted.delete(el); continue }
    if (el.closest('[data-slot="composer-root"]')?.getClientRects().length) return el
  }
  return null
}
function hideFloat() {
  if (floatEl) floatEl.hidden = true
  document.querySelectorAll('[data-hsp-space]').forEach(n => n.removeAttribute('data-hsp-space'))
  floatSig = ''
}
function place() {
  rafId = 0
  const anchor = liveAnchor()
  const cfg = anchor ? configNow() : null
  if (!cfg) { hideFloat(); return }
  const root = anchor.closest('[data-slot="composer-root"]')
  const surface = root.querySelector('[data-slot="composer-surface"]') || root
  const bar = floatBar()
  const sig = Object.keys(PROMPTS).find(k => PROMPTS[k] === cfg) || ''
  if (floatSig !== sig) { buildRow(bar, cfg); floatSig = sig }
  if (!root.hasAttribute('data-hsp-space')) root.setAttribute('data-hsp-space', '')
  // Look like the chat bar: same surface colour, border and corner radius.
  const cs = getComputedStyle(surface)
  bar.style.setProperty('--hsp-r', cs.borderTopLeftRadius || '18px')
  if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') bar.style.setProperty('--hsp-bg', cs.backgroundColor)
  if (cs.borderTopColor && parseFloat(cs.borderTopWidth) > 0) bar.style.setProperty('--hsp-border', cs.borderTopColor)
  const r = surface.getBoundingClientRect()
  bar.hidden = false
  const h = bar.offsetHeight || 36
  bar.style.left = Math.round(r.left) + 'px'
  bar.style.width = Math.round(r.width) + 'px'
  bar.style.top = Math.round(r.top - h - 10) + 'px'
}
function kick() { if (!rafId) rafId = requestAnimationFrame(place) }
function sync(el) { kick() }
function attach(el) {
  if (!el || el.__hsp) return
  el.__hsp = true
  mounted.add(el)
  kick()
}

let timer = null
function Row() {
  return jsx('div', { className: 'hsp-row', 'data-hsp-row': '', hidden: true, role: 'group', 'aria-label': 'Suggested questions', ref: attach })
}

export default {
  id: 'suggested-prompts',
  name: 'Suggested Prompts',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    ctx.register({ id: 'row', area: 'composer.top', order: 0, render: () => jsx(Row, {}) })

    timer = setInterval(kick, 150)
    window.addEventListener('resize', kick)
    ctx.onDispose(() => { clearInterval(timer); window.removeEventListener('resize', kick); if (rafId) cancelAnimationFrame(rafId); rafId = 0; hideFloat(); floatEl?.remove(); floatEl = null; style.remove(); mounted.clear() })
  }
}
