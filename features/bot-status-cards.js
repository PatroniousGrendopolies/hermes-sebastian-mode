/**
 * Bot Status Cards — color-blind-friendly roster for Hermes Desktop.
 *
 * Each bot row becomes a solid card whose state reads through color, motion,
 * pattern AND a word label (never color alone):
 *   NEEDS YOU  light grey + "Needs you" label, avatar hops ~2x/min until opened, pinned to top;
 *              reverts to a normal card after 24h
 *   STUCK      purple diagonal stripes
 *   WORKING    blue with a faint light sweep
 *   (done)     neutral card, no motion
 * Cards slide (FLIP) when they change position; the card that changed state
 * rides on top and nothing is ever see-through.
 *
 * The preview line is replaced by a side-model summary
 * ("<outcome> · <what the user must do>") via the gateway's llm.oneshot,
 * cached per message and capped per hour. Falls back to the raw preview.
 *
 * Only touches attributes/styles React does not own (data-hbsc-*, style.order,
 * style.transform), so toggling the plugin off fully restores stock rows.
 */
import { host } from '@hermes/plugin-sdk'
import { useSyncExternalStore } from 'react'
import { jsx } from 'react/jsx-runtime'

const ID = 'bot-status-cards'
const STYLE_ID = 'hermes-bot-status-cards-style'

// ── tunables ────────────────────────────────────────────────────────────────
const SLIDE_MS = 450
const MAX_SUMMARIES_PER_HOUR = 60
const SUMMARY_DEBOUNCE_MS = 4000
const NEEDS_EXPIRE_MS = 24 * 3600e3 // a needs-you reply older than this counts as done

const CSS = `
/* Flat roster: section wrappers dissolve into the roster grid so status rows can be ordered across
   device sections (Dec 1: a 'now' Needs-you bot sat at the bottom of its own section). */
[data-hbsc-flat]{display:contents !important}
[data-hbsc-folded]{display:none !important}
:root{
  --hbsc-needs:#d9dbe0; --hbsc-needs-border:#d9dbe0; --hbsc-needs-fg:#1c1e22; --hbsc-needs-fg2:#40444b;
  --hbsc-work:rgba(36,74,138,.85);  --hbsc-work-border:rgba(61,100,168,.85);
  --hbsc-stuck-a:#46265a; --hbsc-stuck-b:#33193f; --hbsc-stuck-border:#9b6fbf;
  --hbsc-done:var(--ui-bg-elevated, #1f2127);
  --hbsc-breathe:3.2s; --hbsc-sweep:3.5s;
}
/* Needs you = light neutral grey (never colour alone: the word label stays). Lighter than idle cards in dark mode. */
:root[data-hermes-mode="dark"]{--hbsc-needs:#565a63; --hbsc-needs-border:#565a63; --hbsc-needs-fg:#fff; --hbsc-needs-fg2:#e3e5e9}
@media (prefers-color-scheme: dark){:root:not([data-hermes-mode="light"]){--hbsc-needs:#565a63; --hbsc-needs-border:#565a63; --hbsc-needs-fg:#fff; --hbsc-needs-fg2:#e3e5e9}}
/* No hover cards on roster rows (name · @handle · gateway · mode tooltip): the trigger ignores the pointer, so clicks fall through to the row. */
[data-roster-key] [data-slot="tooltip-trigger"]{pointer-events:none !important}
[data-hbsc-state]{
  position:relative !important; overflow:hidden !important;
  padding-top:10px !important; padding-bottom:10px !important;
  border-radius:18px !important;
  border:none !important;
  background:var(--hbsc-done) !important;
  opacity:1 !important;
  z-index:1;
  min-width:0 !important;
  will-change:transform;
  transition:background-color 450ms ease, filter 450ms ease;
}
[data-hbsc-state] .body{min-width:0 !important}
[data-hbsc-state][class*="bg-(--ui-row-active-background)"]{
  box-shadow:none !important;
  /* Open chat: thick high-contrast ring drawn inside the card (no layout
     shift, never clipped) so it reads on every status colour, colour-blind safe. */
  outline:2px solid #9a9da3 !important;
  outline-offset:-2px !important;
}
/* On coloured cards (grey / blue / purple) the default ring can disappear, so go black. */
[data-hbsc-state="needs"][class*="bg-(--ui-row-active-background)"],
[data-hbsc-state="work"][class*="bg-(--ui-row-active-background)"],
[data-hbsc-state="stuck"][class*="bg-(--ui-row-active-background)"]{
  outline-color:#000 !important;
}
/* Dark mode: reverse it. Soft light gray on coloured cards, light gray on plain ones. */
:root[data-hermes-mode="dark"] [data-hbsc-state][class*="bg-(--ui-row-active-background)"]{outline-color:#c8cbd1 !important}
:root[data-hermes-mode="dark"] [data-hbsc-state="needs"][class*="bg-(--ui-row-active-background)"],
:root[data-hermes-mode="dark"] [data-hbsc-state="work"][class*="bg-(--ui-row-active-background)"],
:root[data-hermes-mode="dark"] [data-hbsc-state="stuck"][class*="bg-(--ui-row-active-background)"]{outline-color:#b4b7bd !important}
@media (prefers-color-scheme: dark){
  :root:not([data-hermes-mode="light"]) [data-hbsc-state][class*="bg-(--ui-row-active-background)"]{outline-color:#c8cbd1 !important}
  :root:not([data-hermes-mode="light"]) [data-hbsc-state="needs"][class*="bg-(--ui-row-active-background)"],
  :root:not([data-hermes-mode="light"]) [data-hbsc-state="work"][class*="bg-(--ui-row-active-background)"],
  :root:not([data-hermes-mode="light"]) [data-hbsc-state="stuck"][class*="bg-(--ui-row-active-background)"]{outline-color:#b4b7bd !important}
}
/* Fallback ring: Hermes 0.23 stopped marking the open bot active for remote (SSH) gateways, so the
   plugin tracks the last opened bot itself (data-hbsc-picked) and rings it the same way. */
[data-hbsc-state][data-hbsc-picked]{box-shadow:none !important; outline:2px solid #9a9da3 !important; outline-offset:-2px !important}
[data-hbsc-state="needs"][data-hbsc-picked],[data-hbsc-state="work"][data-hbsc-picked],[data-hbsc-state="stuck"][data-hbsc-picked]{outline-color:#000 !important}
:root[data-hermes-mode="dark"] [data-hbsc-state][data-hbsc-picked]{outline-color:#c8cbd1 !important}
:root[data-hermes-mode="dark"] [data-hbsc-state="needs"][data-hbsc-picked],:root[data-hermes-mode="dark"] [data-hbsc-state="work"][data-hbsc-picked],:root[data-hermes-mode="dark"] [data-hbsc-state="stuck"][data-hbsc-picked]{outline-color:#b4b7bd !important}
[data-hbsc-moving="lead"]{z-index:30 !important; box-shadow:0 6px 18px rgba(0,0,0,.45) !important}
[data-hbsc-moving="follow"]{z-index:10 !important}

/* Main chat tab: rounded top, square base, quiet neutral fill. */
[data-tree-tab="workspace"]:not([data-vertical="true"]){
  border-radius:12px 12px 0 0 !important;
  background:color-mix(in srgb,var(--ui-bg-elevated,#1f2127) 85%,var(--ui-text-primary,#fff) 15%) !important;
  overflow:hidden;
}

/* Empty status wrappers must not indent the title after dots are hidden. */
[data-hbsc-state] span:has(> span.flex.items-center[class~="gap-0.5"] > [class*="rounded-full"]){display:none !important}
[data-hbsc-state] .flex.items-center[class~="gap-0.5"]:has([class*="rounded-full"]){display:none !important}
[data-hbsc-state] span[class*="font-medium"]{display:flex;align-items:baseline;gap:6px;font-weight:700 !important}
/* Status sits at the right of the header, immediately before the time. */
[data-hbsc-state] div.items-baseline.justify-between{min-width:0 !important}
[data-hbsc-state] div.items-baseline.justify-between > div {flex:1;min-width:0;order:0}
[data-hbsc-state] div.items-baseline.justify-between > span {order:2;flex:0 0 28px;width:28px;text-align:right}
[data-hbsc-state] div.items-baseline.justify-between::after {
  content:"";font-size:10px;font-weight:600;opacity:.85;white-space:nowrap;order:1;flex:0 0 64px;width:64px;text-align:left;
}
[data-hbsc-state="needs"] div.items-baseline.justify-between::after{content:"Needs you"}
[data-hbsc-state="stuck"] div.items-baseline.justify-between::after{content:"Stuck"}
[data-hbsc-state="work"] div.items-baseline.justify-between::after{content:"Working"}
/* Dismiss has no visible button any more (it floated white over the cards); it stays
   reachable with ⌥D while a needs-you card is hovered or focused. The node is kept hidden. */
.hbsc-dismiss{display:none !important}
/* Match the message composer to the rounded cards. */
[data-slot="composer-root"], [data-slot="composer-surface"]{border-radius:18px !important}
[data-slot="composer-surface"]{border:1px solid #55585e !important}
/* Only top-level reply prose; tool and thinking markdown are nested deeper. */
[data-slot="aui_assistant-message-content"] > .aui-md {
  background:color-mix(in srgb, var(--ui-bg-elevated) 94%, var(--ui-text-primary) 6%);
  border:none;border-radius:18px;
  padding:12px 16px !important;
  margin-block:6px;
  box-sizing:border-box;
}

/* Session list: preserve native grouping, controls, and drag ordering. */
[data-hssc-state]{
  position:relative;isolation:isolate;
  transition:background-color 450ms ease, filter 450ms ease;
  background:var(--hbsc-done) !important;
  border:none !important;border-radius:18px !important;box-shadow:none !important;
  padding-block:10px !important;margin-block:1px;opacity:1 !important;
}
[data-hssc-state] .hover-marquee{font-weight:700 !important}
/* side-model summary under the session title (raw preview stays hidden) */
[data-hssc-summary]::after{
  content:attr(data-hssc-summary);display:block;margin-top:2px;
  font-size:11px;font-weight:400;line-height:1.35;opacity:.78;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;
}
[data-hssc-summary] > span[class*="text-[0.625rem]"]{display:none !important}
[data-hssc-state] > button{background:transparent !important;min-width:0}
[data-hssc-state] > .arc-border{display:none !important}
[data-hssc-state] [class*="rounded-full"][class*="size-1"]{display:none !important}
[data-hssc-state] [data-row-actions]::before{
  content:attr(data-hssc-label);font-size:10px;font-weight:600;
  white-space:nowrap;margin-right:8px;opacity:.85;
}
[data-hssc-state="needs"]{background:var(--hbsc-needs) !important}
[data-hssc-state="work"]{background:var(--hbsc-work) !important}
[data-hssc-state="work"]::after{
  content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.07) 50%,transparent 65%);
  animation:hbsc-session-sweep var(--hbsc-sweep) linear infinite;
  background-size:300% 100%;
}
@keyframes hbsc-session-sweep{from{background-position:150% 0}to{background-position:-50% 0}}
[data-hssc-state="stuck"]{background:repeating-linear-gradient(135deg,var(--hbsc-stuck-a) 0 10px,var(--hbsc-stuck-b) 10px 20px) !important}
[data-hssc-state="work"], [data-hssc-state="stuck"],
[data-hssc-state="work"] *, [data-hssc-state="stuck"] *{color:white !important}
[data-hssc-state="needs"], [data-hssc-state="needs"] *{color:var(--hbsc-needs-fg) !important}
@media(prefers-reduced-motion:reduce){[data-hssc-state],[data-hssc-state]::after{animation:none !important;transition:none !important}}

/* the tiny dots are replaced by the card itself (label + color + motion) */
[data-hbsc-state] [class*="rounded-full"][class*="size-1"]{display:none !important}

[data-hbsc-state="needs"]{background:var(--hbsc-needs) !important;border-color:var(--hbsc-needs-border) !important}
/* Avatar hop: ~0.8s double hop in a 30s cycle, per-card delay (--hbsc-jump-delay), stops once acknowledged. */
[data-hbsc-state="needs"]:not([data-hbsc-ack]) :is(svg[data-bot-face], img){
  animation:hbsc-jump 30s ease-in-out var(--hbsc-jump-delay,0s) infinite !important; transform-origin:50% 90%;
}
@keyframes hbsc-jump{
  0%,3.4%,100%{transform:translateY(0)}
  0.8%{transform:translateY(-5px)}
  1.6%{transform:translateY(0)}
  2.4%{transform:translateY(-5px)}
  3%{transform:translateY(0)}
}

[data-hbsc-state="work"]{background:var(--hbsc-work) !important;border-color:var(--hbsc-work-border) !important}
[data-hbsc-state="work"]::after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.07) 50%,transparent 65%);
  animation:hbsc-sweep var(--hbsc-sweep) linear infinite;
}
@keyframes hbsc-sweep{from{transform:translateX(-100%)}to{transform:translateX(100%)}}

[data-hbsc-state="stuck"]{
  background:repeating-linear-gradient(135deg,var(--hbsc-stuck-a) 0 10px,var(--hbsc-stuck-b) 10px 20px) !important;
  border-color:var(--hbsc-stuck-border) !important;
}
[data-hbsc-state="work"],[data-hbsc-state="stuck"]{color:#fff !important}
[data-hbsc-state="work"] *,[data-hbsc-state="stuck"] *{color:#fff !important}
[data-hbsc-state="needs"]{color:var(--hbsc-needs-fg) !important}
[data-hbsc-state="needs"] *{color:var(--hbsc-needs-fg) !important}
[data-hbsc-state="needs"] [class*="text-(--ui-text-tertiary)"]{color:var(--hbsc-needs-fg2) !important}
[data-hbsc-state="work"] [class*="text-(--ui-text-tertiary)"],
[data-hbsc-state="stuck"] [class*="text-(--ui-text-tertiary)"]{color:rgba(255,255,255,.88) !important}

/* summary replaces the raw preview (original text kept for hover) */
[data-hbsc-summary] > span.truncate{display:none !important}
[data-hbsc-summary]::after{
  content:attr(data-hbsc-summary);
  min-width:0; flex:1 1 auto; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}

@media (prefers-reduced-motion: reduce){
  [data-hbsc-state]{animation:none !important; transition:none !important}
  [data-hbsc-state]::after{animation:none !important}
  [data-hbsc-state="needs"]:not([data-hbsc-ack]) :is(svg[data-bot-face], img){animation:none !important}
}
`

// ── helpers ─────────────────────────────────────────────────────────────────
const RANK = { work: -3, needs: -2, stuck: -1, done: 0 }

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

function dotState(row) {
  if (row.querySelector('[class*="codicon-warning"]')) return 'stuck'
  const dot = row.querySelector('[role="status"][class*="rounded-full"]')
  const cls = dot ? dot.className : ''
  if (cls.includes('bg-amber-500')) return 'needs'
  if (cls.includes('(--ui-accent)')) return 'work'
  if (cls.includes('bg-(--ui-success)')) return 'unread'
  return 'idle'
}

/** The element the list container actually lays out (React may wrap the row). */
function flowItem(row) {
  let item = row
  for (let i = 0; i < 4 && item.parentElement; i++) {
    const d = getComputedStyle(item.parentElement).display
    if (d.includes('grid') || d.includes('flex')) return item
    item = item.parentElement
  }
  return row
}

/** Age displayed by the roster; equal rounded ages retain native order. */
/** Roster grid whose children are laid out (sections dissolve into it). */
function rosterRoot() {
  return document.querySelector("[data-slot='bots-roster'] > div")
}

/** Dissolve every section that holds bot rows into the roster grid (display:contents), except the
 *  Hidden block. Returns leaf items in visual section order, each with the base order it keeps when
 *  its bot needs nothing: gateway-order's section order + its position inside the section. */
function flattenRoster(root) {
  const leaves = []
  const isWrapper = c => {
    const rows = c.querySelectorAll('[data-roster-key]')
    return rows.length === 1 && (rows[0].textContent || '').trim() === (c.textContent || '').trim()
  }
  const walk = (el, base, counter) => {
    if (!el.hasAttribute('data-hbsc-flat')) el.setAttribute('data-hbsc-flat', '')
    for (const c of el.children) {
      const hasRows = c.matches('[data-roster-key]') || c.querySelector('[data-roster-key]')
      if (!hasRows || c.matches('[data-roster-key]') || isWrapper(c)) {
        leaves.push({ el: c, sec: base, n: counter.n, base: base + 1 + counter.n++, row: c.matches('[data-roster-key]') ? c : c.querySelector('[data-roster-key]') })
      } else walk(c, base, counter)
    }
  }
  // Dec 1 ("fix this for good"): a bot created after Desktop launched has no match in Desktop's
  // cached host inventory, so Desktop files it under an untagged "Current gateway" section even
  // though it lives on the active gateway (Mac mini). Fold that section into the biggest device
  // section and hide its heading; Desktop's own refresh moves it there for real a few minutes later.
  const label = sec => (sec.querySelector('button')?.textContent || '').replace(/\s*\d+\s*$/, '').trim()
  const secs = [...root.children].map((sec, i) => {
    const secOrder = Number.parseInt(sec.style.order, 10)
    return {
      sec, base: Number.isFinite(secOrder) ? secOrder : i * 20000,
      skip: sec.classList.contains('border-t') || !sec.querySelector('[data-roster-key]'), // Hidden block / no bots
      current: /^current gateway$/i.test(label(sec)),
      size: sec.querySelectorAll('[data-roster-key]').length
    }
  })
  const target = secs.filter(x => !x.skip && !x.current).sort((a, b) => b.size - a.size)[0]
  for (const x of secs) {
    if (x.skip) {
      if (x.sec.hasAttribute('data-hbsc-flat')) x.sec.removeAttribute('data-hbsc-flat')
      continue
    }
    const fold = x.current && target
    const from = leaves.length
    walk(x.sec, fold ? target.base : x.base, { n: fold ? 900 : 0 })
    for (const l of leaves.slice(from)) {
      const away = fold && !l.row
      if (away !== l.el.hasAttribute('data-hbsc-folded')) away ? l.el.setAttribute('data-hbsc-folded', '') : l.el.removeAttribute('data-hbsc-folded')
    }
  }
  return leaves
}

function rowAgeSeconds(row) {
  const stamp = row.querySelector('div.items-baseline.justify-between > span')?.textContent?.trim().toLowerCase() || ''
  if (stamp === 'now') return 0
  const match = stamp.match(/^(\d+)\s*(s|m|h|d|w|mo|y)$/)
  if (!match) return Infinity
  return Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400, w: 604800, mo: 2592000, y: 31536000 }[match[2]]
}

function previewLine(row) {
  return row.querySelector('div[class*="text-xs"]')
}

/** Row timestamp ("now", "5m", "3h", "2d") is under a day old. */
function recent(row) {
  const stamp = [...row.querySelectorAll('span[class*="shrink-0"][class*="text-[0.6875rem]"]')]
    .map(el => (el.textContent || '').trim())
    .find(t => /^(now|\d+\s*[smhdwy])/i.test(t))
  if (!stamp) return true
  return /^(now|\d+\s*[smh]\b)/i.test(stamp) || /^\d+\s*(min|sec|hr|h|m|s)/i.test(stamp)
}

function previewText(row) {
  const span = previewLine(row)?.querySelector('span.truncate')
  return span ? span.textContent || '' : ''
}

/** Message timestamp (epoch s/ms number or ISO string) -> epoch ms, or 0 when unknown. */
function messageMs(t) {
  if (typeof t === 'number' && isFinite(t)) return t < 1e12 ? t * 1000 : t
  const d = typeof t === 'string' ? Date.parse(t) : NaN
  return isFinite(d) ? d : 0
}

function jumpDelay(key) {
  return `-${parseInt(hash(key), 36) % 3000 / 100}s` // stable 0-30s offset per bot so cards never hop in unison
}

function textOf(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) return content.map(p => (typeof p === 'string' ? p : p?.text || '')).join(' ')
  return ''
}

const SUMMARY_INSTRUCTIONS =
  'You write one status line for a sidebar that lists AI assistant bots. ' +
  'Read the latest reply and output ONLY compact JSON: {"s":"<status>","n":<true|false>}. ' +
  '"s" is at most 60 characters, formatted "<what was done or found> · <what the user must do, or nothing needed>". ' +
  'Plain past-tense words, no emoji, no quotes from the reply, no em dashes, no exclamation marks. ' +
  '"n" is true only if the assistant is waiting on the user for a reply, decision, approval or physical action.'

function parseSummary(res) {
  const raw = String(res?.text || '').trim()
  let parsed = null
  try { parsed = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) } catch {}
  const s = String(parsed?.s || '').replace(/\s+/g, ' ').replace(/—/g, '·').trim().slice(0, 70)
  return s ? { s, n: !!parsed?.n } : null
}

/** Invisible marker that hands the row's durable session id to the scanner. */
function SessionIdMarker({ sessionId }) {
  return jsx('span', { 'data-hssc-sid': sessionId, hidden: true })
}

// ── counter store (for the status bar) ─────────────────────────────────────
let counts = { needs: 0, work: 0, stuck: 0 }
const listeners = new Set()
function setCounts(next) {
  if (next.needs === counts.needs && next.work === counts.work && next.stuck === counts.stuck) return
  counts = next
  listeners.forEach(fn => fn())
}
function CounterChip() {
  const c = useSyncExternalStore(fn => (listeners.add(fn), () => listeners.delete(fn)), () => counts)
  const parts = []
  if (c.needs) parts.push(`${c.needs} need${c.needs === 1 ? 's' : ''} you`)
  if (c.stuck) parts.push(`${c.stuck} stuck`)
  if (c.work) parts.push(`${c.work} working`)
  if (!parts.length) return null
  return jsx('button', {
    type: 'button',
    title: 'Jump to the first bot that needs you',
    onClick: () => document.querySelector('[data-hbsc-state="needs"],[data-hbsc-state="stuck"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    style: { font: 'inherit', fontSize: '11px', padding: '0 6px', background: 'transparent', border: 0, color: c.needs ? '#d9a46a' : 'inherit', cursor: 'pointer', fontWeight: c.needs ? 600 : 400 },
    children: parts.join(' · ')
  })
}

// ── plugin ──────────────────────────────────────────────────────────────────
function botRowsInVisualOrder(root = document) {
  // One entry per bot: skip elements nested inside another roster element and
  // later duplicates of the same key, or a bot listed twice traps ⌘↑/⌘↓ on it.
  const seen = new Set()
  return [...root.querySelectorAll('[data-roster-key]')]
    .filter(row => row.getClientRects().length > 0 && !row.parentElement?.closest?.('[data-roster-key]'))
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    .filter(row => {
      const key = row.getAttribute('data-roster-key')
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

// The bot we last switched to (by ⌘↑/⌘↓ or a click). Desktop paints the active
// highlight a few frames after the click, and on remote gateways sometimes not at
// all, so a step that trusted the highlight alone restarted from the top/bottom.
let lastStepKey = ''

function rememberBot(row) {
  lastStepKey = row?.getAttribute?.('data-roster-key') || lastStepKey
}

// Hermes v1 redesigned sidebar has no [data-roster-key] rows: each bot is a
// [data-slot=agent-group] card (aria-label "<name> · <gateway>") whose button is
// .portal-agent-chat; the open one has [data-active-agent] on its heading.
function v1Cards(root = document) {
  const seen = new Set()
  return [...root.querySelectorAll("[data-slot='agent-group']")]
    .filter(c => c.getClientRects().length > 0 && c.querySelector('.portal-agent-chat'))
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    .filter(c => { const k = c.getAttribute('aria-label') || ''; if (seen.has(k)) return false; seen.add(k); return true })
}

let lastV1Key = ''
let lastStepAt = 0

function stepBot(direction, root = document) {
  const rows = botRowsInVisualOrder(root)
  if (!rows.length) {
    const cards = v1Cards(root)
    if (!cards.length) return false
    const key = c => c.getAttribute('aria-label') || ''
    // The open card (agents-recent's outline) is the truth; fall back to our last step.
    let cur = cards.findIndex(c => c.hasAttribute('data-ar-picked'))
    if (cur < 0 && lastV1Key) cur = cards.findIndex(c => key(c) === lastV1Key)
    if (cur < 0) cur = cards.findIndex(c => c.querySelector('[data-active-agent]') || c.getAttribute('aria-current') === 'true')
    const next = cur < 0 ? (direction > 0 ? 0 : cards.length - 1) : (cur + direction + cards.length) % cards.length
    const card = cards[next]
    lastV1Key = key(card)
    // Only scroll when the card is actually out of view, and only the sidebar list itself.
    let sc = card.parentElement
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
    const r = card.getBoundingClientRect(), b = sc?.getBoundingClientRect?.()
    if (sc && b && (r.top < b.top || r.bottom > b.bottom)) {
      window.__svScrollOK = true
      try { sc.scrollTop += r.top < b.top ? r.top - b.top - 8 : r.bottom - b.bottom + 8 } finally { window.__svScrollOK = false }
    }
    card.querySelector('.portal-agent-chat').click()
    return true
  }
  let current = lastStepKey ? rows.findIndex(row => row.getAttribute('data-roster-key') === lastStepKey) : -1
  if (current < 0) current = rows.findIndex(row => row.className.includes('bg-(--ui-row-active-background)'))
  if (current < 0) current = rows.findIndex(row => row.hasAttribute('data-hbsc-picked'))
  const next = current < 0
    ? (direction > 0 ? 0 : rows.length - 1)
    : (current + direction + rows.length) % rows.length
  const row = rows[next]
  rememberBot(row)
  row.scrollIntoView?.({ block: 'nearest' })
  row.click()
  return true
}

function isEmptyEditable(target) {
  const el = target?.closest?.('textarea, input, [contenteditable="true"], [contenteditable=""]')
  if (!el) return false
  const text = 'value' in el && el.tagName !== 'DIV' ? el.value : el.innerText
  return !String(text || '').replace(/[\s\u200b]+/g, '')
}

export default {
  id: ID,
  name: 'Bot Status Cards',
  register(ctx) {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const cache = ctx.storage.get('summaries', {}) // key -> {s, n, at}
    const dismissed = ctx.storage.get('dismissed', {})
    const needsInfo = ctx.storage.get('needsInfo', {}) // rosterKey -> {h: reply hash, at: ms the reply landed}
    const acked = ctx.storage.get('acked', {}) // rosterKey -> reply hash the user already opened
    const appliedOrders = new Map() // roster key -> last committed layout position
    const lastRank = new Map() // rosterKey -> rank
    const pending = new Map() // rosterKey -> timer disposer
    const inflight = new Set()
    let calls = ctx.storage.get('calls', []) // timestamps
    let profileRows = { at: 0, byName: {} }
    const sessionChecks = new Map() // session id -> last poll time
    let hovering = false
    let deferred = false
    let scheduled = false
    let picked = ctx.storage.get('picked', null) // last opened bot row key (fallback ring)

    let dismissRow = null
    const dismissButton = document.createElement('button')
    dismissButton.type = 'button'
    dismissButton.className = 'hbsc-dismiss'
    dismissButton.hidden = true
    document.body.appendChild(dismissButton)
    ctx.onDispose(() => dismissButton.remove())

    function positionDismiss() {
      const row = dismissRow
      const key = row?.getAttribute('data-roster-key')
      const canUndo = key && dismissed[key] === hash(previewText(row))
      for (const marked of document.querySelectorAll('[data-hbsc-dismiss-host]')) {
        if (marked !== row) marked.removeAttribute('data-hbsc-dismiss-host')
      }
      if (!row?.isConnected || (row.dataset.hbscState !== 'needs' && !canUndo)) {
        row?.removeAttribute('data-hbsc-dismiss-host')
        dismissButton.hidden = true
        return
      }
      row.setAttribute('data-hbsc-dismiss-host', '')
      const rect = row.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) { dismissButton.hidden = true; return }
      const text = canUndo ? 'Undo' : 'Dismiss'
      if (dismissButton.textContent !== text) dismissButton.textContent = text
      const label = canUndo ? 'Undo dismissal' : 'Dismiss needs you for this message'
      if (dismissButton.getAttribute('aria-label') !== label) dismissButton.setAttribute('aria-label', label)
      dismissButton.title = label
      dismissButton.hidden = false
      const name = row.querySelector('span[class*="font-medium"]')
      const titleRect = name?.getBoundingClientRect() || rect
      dismissButton.style.left = `${titleRect.right + 6}px`
      dismissButton.style.top = `${titleRect.top + (titleRect.height - dismissButton.offsetHeight) / 2}px`
    }
    function targetDismiss(e) {
      if (e.target === dismissButton) return
      dismissRow = e.target?.closest?.('[data-roster-key]') || null
      positionDismiss()
    }
    ctx.addEventListener(document, 'pointerover', targetDismiss)
    ctx.addEventListener(document, 'focusin', targetDismiss)
    // Keyboard shortcut while a bot row is focused; no nested interactive controls.
    ctx.addEventListener(document, 'keydown', e => {
      if (e.altKey && !e.metaKey && !e.ctrlKey && (e.code === 'KeyD' || e.key.toLowerCase() === 'd') && dismissRow && !dismissButton.hidden) {
        e.preventDefault(); dismissButton.click()
      }
    })
    ctx.addEventListener(document, 'scroll', () => { dismissRow = null; positionDismiss() }, true)
    ctx.addEventListener(window, 'resize', positionDismiss)
    ctx.addEventListener(dismissButton, 'click', e => {
      e.preventDefault(); e.stopPropagation()
      const row = dismissRow
      if (!row?.isConnected) return
      const key = row.getAttribute('data-roster-key')
      const fingerprint = hash(previewText(row))
      if (dismissed[key] === fingerprint) delete dismissed[key]
      else if (row.dataset.hbscState === 'needs') dismissed[key] = fingerprint
      ctx.storage.set('dismissed', dismissed)
      scan()
    })

    function saveCache() {
      const keys = Object.keys(cache).filter(k => !k.startsWith('pv:') && !k.startsWith('latest:') && !k.startsWith('rt:'))
      if (keys.length > 300) keys.sort((a, b) => cache[a].at - cache[b].at).slice(0, keys.length - 300).forEach(k => delete cache[k])
      ctx.storage.set('summaries', cache)
    }

    async function profiles() {
      if (Date.now() - profileRows.at < 20000) return profileRows.byName
      try {
        const res = await host.request('profiles.list', {})
        const list = Array.isArray(res) ? res : res?.profiles || res?.rows || []
        const byName = {}
        for (const p of list) if (p?.name) byName[p.name] = p
        profileRows = { at: Date.now(), byName }
      } catch {}
      return profileRows.byName
    }

    async function latestTurn(name) {
      const p = (await profiles())[name]
      const sess = p?.canonical_session || p?.last_session
      const sid = sess?.resolved_id || sess?.id
      if (!sid || !window.hermesDesktop?.api) return null
      try {
        const res = await window.hermesDesktop.api({
          path: `/api/sessions/${encodeURIComponent(sid)}/messages?profile=${encodeURIComponent(name)}&limit=6&order=latest`
        })
        const msgs = (res?.messages || []).filter(m => m.role === 'user' || m.role === 'assistant')
        // 'latest' order may come newest-first or oldest-first; normalise by id/timestamp when present.
        const sorted = msgs.slice().sort((a, b) => (a.timestamp ?? a.id ?? 0) > (b.timestamp ?? b.id ?? 0) ? 1 : -1)
        const last = sorted[sorted.length - 1]
        if (!last) return null
        const lastUser = [...sorted].reverse().find(m => m.role === 'user')
        return { role: last.role, text: textOf(last.content), ask: lastUser ? textOf(lastUser.content) : '', ts: messageMs(last.timestamp ?? last.created_at) }
      } catch {
        return null
      }
    }

    function budgetOk() {
      const hourAgo = Date.now() - 3600e3
      calls = calls.filter(t => t > hourAgo)
      return calls.length < MAX_SUMMARIES_PER_HOUR
    }

    async function summarize(rosterKey, name, preview) {
      if (inflight.has(rosterKey)) return
      inflight.add(rosterKey)
      try {
        const turn = await latestTurn(name)
        if (turn && turn.role === 'user') return // the user spoke last: nothing to summarize yet
        const body = (turn?.text || preview).slice(-4000)
        const key = `${name}:${hash(body)}`
        if (turn?.ts && turn.role === 'assistant') cache[`rt:${rosterKey}`] = { h: hash(preview), t: turn.ts }
        if (cache[key]) { cache[`latest:${rosterKey}`] = { k: key, at: Date.now() }; saveCache(); schedule(); return }
        if (!budgetOk()) return
        calls.push(Date.now())
        ctx.storage.set('calls', calls)
        const res = await host.request('llm.oneshot', {
          profile: name,
          task: 'title_generation',
          temperature: 0.2,
          max_tokens: 80,
          instructions: SUMMARY_INSTRUCTIONS,
          input: `The user asked: ${turn?.ask?.slice(0, 600) || '(unknown)'}\n\nBot replied:\n${body}`
        })
        // Do not attach a late summary to a newer user reply.
        if (cache[`pv:${rosterKey}`] !== hash(preview)) return
        const parsed = parseSummary(res)
        if (!parsed) return
        cache[key] = { ...parsed, at: Date.now() }
        saveCache()
        cache[`latest:${rosterKey}`] = { k: key, at: Date.now() }
        saveCache()
        schedule()
      } catch {
        // gateway/model hiccup: keep the raw preview, try again on the next change
      } finally {
        inflight.delete(rosterKey)
      }
    }

    function summaryFor(rosterKey, preview) {
      const latest = cache[`latest:${rosterKey}`]
      const entry = latest && cache[latest.k]
      if (!entry) return null
      // Stale if the preview moved on since that summary (new message landed).
      if (cache[`pv:${rosterKey}`] && cache[`pv:${rosterKey}`] !== hash(preview)) return null
      return entry
    }

    function flip(items, mutate, leadKeys) {
      const before = new Map(items.map(it => [it, it.getBoundingClientRect().top]))
      mutate()
      if (reduceMotion?.matches) return
      for (const it of items) {
        const dy = before.get(it) - it.getBoundingClientRect().top
        if (Math.abs(dy) < 1) continue
        const row = it.matches('[data-roster-key]') ? it : it.querySelector('[data-roster-key]')
        const lead = row && leadKeys.has(row.getAttribute('data-roster-key'))
        if (row) row.setAttribute('data-hbsc-moving', lead ? 'lead' : 'follow')
        it.style.position = it.style.position || 'relative'
        it.style.zIndex = lead ? '30' : '10'
        it.style.transition = 'background-color 450ms ease, filter 450ms ease'
        it.style.transform = `translateY(${dy}px)`
        it.getBoundingClientRect() // commit the inverted position
        it.style.transition = `transform ${SLIDE_MS}ms cubic-bezier(.2,.8,.2,1), background-color 450ms ease, filter 450ms ease`
        it.style.transform = ''
        ctx.setTimeout(() => {
          it.style.transition = ''
          it.style.zIndex = ''
          row?.removeAttribute('data-hbsc-moving')
        }, SLIDE_MS + 40)
      }
    }

    function scanSessions() {
      // Only session shells, not nav buttons, date headings or bot rows.
      for (const row of document.querySelectorAll('.row-hover:has(.hover-marquee)')) {
        if (row.matches('[data-roster-key]') || row.querySelector('[data-roster-key]')) continue
        const sid = row.querySelector('[data-hssc-sid]')?.getAttribute('data-hssc-sid')
        const sum = sid ? sessionSummary(sid) : null
        const raw = row.dataset.working === 'true' ? 'work' : dotState(row)
        let state = ['work', 'needs', 'stuck'].includes(raw) ? raw : 'done'
        if (state === 'done' && sum?.n) state = 'needs'
        if (row.getAttribute('data-hssc-state') !== state) row.setAttribute('data-hssc-state', state)
        const actions = row.querySelector('[data-row-actions]')
        const label = { work: 'Working', needs: 'Needs you', stuck: 'Stuck', done: '' }[state]
        if (actions && actions.getAttribute('data-hssc-label') !== label) actions.setAttribute('data-hssc-label', label)
        const holder = row.querySelector('.hover-marquee')?.closest('span.flex-1, div.flex-col')
        if (holder) {
          const text = state === 'work' ? '' : sum?.s || ''
          if (text && holder.getAttribute('data-hssc-summary') !== text) holder.setAttribute('data-hssc-summary', text)
          else if (!text && holder.hasAttribute('data-hssc-summary')) holder.removeAttribute('data-hssc-summary')
        }
        if (sid && raw !== 'work') refreshSession(sid)
      }
    }

    function sessionSummary(sid) {
      const latest = cache[`slatest:${sid}`]
      return latest ? cache[latest.k] || null : null
    }

    // Poll each visible session's latest turn at most every 2 minutes; only a new
    // assistant reply costs a side-model call (cached by message text).
    async function refreshSession(sid) {
      const checked = sessionChecks.get(sid) || 0
      if (inflight.has(`s:${sid}`) || Date.now() - checked < 120000) return
      sessionChecks.set(sid, Date.now())
      inflight.add(`s:${sid}`)
      try {
        const res = await window.hermesDesktop?.api?.({
          path: `/api/sessions/${encodeURIComponent(sid)}/messages?limit=6&order=latest`
        })
        const msgs = (res?.messages || []).filter(m => m.role === 'user' || m.role === 'assistant')
        const sorted = msgs.slice().sort((a, b) => (a.timestamp ?? a.id ?? 0) > (b.timestamp ?? b.id ?? 0) ? 1 : -1)
        const last = sorted[sorted.length - 1]
        if (!last || last.role !== 'assistant') {
          if (cache[`slatest:${sid}`]) { delete cache[`slatest:${sid}`]; saveCache(); schedule() }
          return
        }
        const ask = [...sorted].reverse().find(m => m.role === 'user')
        const body = textOf(last.content).slice(-4000)
        if (!body.trim()) return
        const key = `session:${hash(body)}`
        if (!cache[key]) {
          if (!budgetOk()) { sessionChecks.delete(sid); return }
          calls.push(Date.now())
          ctx.storage.set('calls', calls)
          const out = await host.request('llm.oneshot', {
            task: 'title_generation', temperature: 0.2, max_tokens: 80,
            instructions: SUMMARY_INSTRUCTIONS.replace('AI assistant bots', 'chat sessions'),
            input: `The user asked: ${ask ? textOf(ask.content).slice(0, 600) : '(unknown)'}\n\nAssistant replied:\n${body}`
          })
          const parsed = parseSummary(out)
          if (!parsed) return
          cache[key] = { ...parsed, at: Date.now() }
        }
        cache[`slatest:${sid}`] = { k: key, at: Date.now() }
        saveCache()
        schedule()
      } catch {
        // offline or session gone: try again on a later pass
      } finally {
        inflight.delete(`s:${sid}`)
      }
    }

    function scan() {
      scheduled = false
      scanSessions()
      const rows = [...document.querySelectorAll('[data-roster-key]')]
      const next = { needs: 0, work: 0, stuck: 0 }
      const reorders = []
      const leadKeys = new Set()
      const recency = new Map([...rows].sort((a, b) => rowAgeSeconds(a) - rowAgeSeconds(b)).map((row, index) => [row, index]))
      let newestNeeds = null
      const needAt = new Map() // row -> ms its Needs-you reply landed
      const stateOf = new Map()

      for (const row of rows) {
        const rosterKey = row.getAttribute('data-roster-key')
        const name = rosterKey.split('::').slice(1).join('::') || rosterKey
        const raw = dotState(row)
        const preview = previewText(row)
        const pvHash = hash(preview)

        // summary bookkeeping: preview changed and the bot is not mid-turn → (re)summarize soon
        if (raw !== 'work' && preview) {
          if (cache[`pv:${rosterKey}`] !== pvHash) {
            cache[`pv:${rosterKey}`] = pvHash
            delete cache[`latest:${rosterKey}`]
            pending.get(rosterKey)?.()
            pending.set(rosterKey, ctx.setTimeout(() => { pending.delete(rosterKey); summarize(rosterKey, name, preview) }, SUMMARY_DEBOUNCE_MS))
          }
        }
        const sum = raw === 'work' ? null : summaryFor(rosterKey, preview)

        let state = raw === 'needs' || raw === 'stuck' || raw === 'work' ? raw : 'done'
        // Reading and elapsed time do not resolve a request. A new reply invalidates
        // this message-bound summary; the working signal takes precedence.
        if (state === 'done' && sum?.n) state = 'needs'
        // Local, message-bound override; never send, archive, or mark read.
        if (dismissed[rosterKey] && (dismissed[rosterKey] !== pvHash || raw === 'work')) {
          delete dismissed[rosterKey]
          ctx.storage.set('dismissed', dismissed)
        }
        if (state === 'needs' && dismissed[rosterKey] === pvHash) state = 'done'
        // How long has this reply been waiting? Earliest of: first seen, the displayed age, the message timestamp.
        if (state === 'needs') {
          const now = Date.now()
          let info = needsInfo[rosterKey]
          if (!info || info.h !== pvHash) info = needsInfo[rosterKey] = { h: pvHash, at: now }
          const age = rowAgeSeconds(row)
          let at = info.at
          if (isFinite(age)) at = Math.min(at, now - age * 1000)
          const rt = cache[`rt:${rosterKey}`]
          if (rt && rt.h === pvHash && rt.t) at = Math.min(at, rt.t)
          if (at !== info.at) info.at = at
          ctx.storage.set('needsInfo', needsInfo)
          if (now - info.at >= NEEDS_EXPIRE_MS) state = 'done'
          else needAt.set(row, info.at)
        }
        if (state === 'needs') {
          if (!row.style.getPropertyValue('--hbsc-jump-delay')) row.style.setProperty('--hbsc-jump-delay', jumpDelay(rosterKey))
        }
        const isAcked = state === 'needs' && acked[rosterKey] === pvHash
        if (isAcked !== row.hasAttribute('data-hbsc-ack')) {
          if (isAcked) row.setAttribute('data-hbsc-ack', '')
          else row.removeAttribute('data-hbsc-ack')
        }

        if (row.getAttribute('data-hbsc-state') !== state) row.setAttribute('data-hbsc-state', state)
        const nativeActive = rows.some(r => r.className.includes('bg-(--ui-row-active-background)'))
        const wantPicked = !nativeActive && picked === rosterKey
        if (wantPicked !== row.hasAttribute('data-hbsc-picked')) {
          if (wantPicked) row.setAttribute('data-hbsc-picked', '')
          else row.removeAttribute('data-hbsc-picked')
        }
        if (state === 'needs' && (!newestNeeds || recency.get(row) < recency.get(newestNeeds))) newestNeeds = row
        if (state in next) next[state]++

        const line = previewLine(row)
        if (line) {
          if (sum?.s) {
            if (line.getAttribute('data-hbsc-summary') !== sum.s) line.setAttribute('data-hbsc-summary', sum.s)
            if (line.hasAttribute('title')) line.removeAttribute('title') // native tooltip = white box over the cards
          } else if (line.hasAttribute('data-hbsc-summary')) {
            line.removeAttribute('data-hbsc-summary')
            line.removeAttribute('title')
          }
        }

        stateOf.set(row, state)
        if (lastRank.has(rosterKey) && lastRank.get(rosterKey) !== RANK[state]) leadKeys.add(rosterKey)
        lastRank.set(rosterKey, RANK[state])
      }
      setCounts(next)
      positionDismiss()

      // One order across every device section: Working, then Needs you strictly newest first,
      // then Stuck, then everything else in its own section as Desktop laid it out.
      const root = rosterRoot()
      const leaves = root ? flattenRoster(root) : rows.map(r => ({ el: flowItem(r), base: 0, row: r }))
      const active = leaves.filter(l => l.row && RANK[stateOf.get(l.row)])
      const t = l => {
        const st = stateOf.get(l.row)
        // Sort by the time shown on the row (what the user reads), not when the Needs-you reply was
        // first recorded: Dec 1 an 18m row sat under a 4h one.
        const age = rowAgeSeconds(l.row)
        if (st === 'needs' && !isFinite(age)) return needAt.get(l.row) ?? 0
        return isFinite(age) ? Date.now() - age * 1000 : 0
      }
      active.sort((a, b) => RANK[stateOf.get(a.row)] - RANK[stateOf.get(b.row)] || t(b) - t(a))
      // Dec 1: the user wants active bots at the top of THEIR OWN section (under "Mac Mini"), not
      // floated above every section. Per section: heading, Working, Needs you newest first, Stuck,
      // then the rest in Desktop's order. Orders stay inside the section's x20000 band.
      const wantOf = new Map()
      if (root) {
        const firstRowN = new Map()
        for (const l of leaves) if (l.row && !firstRowN.has(l.sec)) firstRowN.set(l.sec, l.n)
        const slot = new Map()
        for (const l of active) { const i = slot.get(l.sec) ?? 0; slot.set(l.sec, i + 1); wantOf.set(l, String(l.sec + 100 + i)) }
        for (const l of leaves) {
          if (wantOf.has(l)) continue
          const before = !l.row && l.n < (firstRowN.get(l.sec) ?? Infinity) // section heading etc.
          wantOf.set(l, String(l.sec + (before ? 1 + l.n : 5000 + l.n)))
        }
      } else active.forEach((l, i) => wantOf.set(l, String(-100000 + i)))
      for (const l of leaves) {
        const want = wantOf.get(l) ?? (root ? String(l.base) : '')
        if (l.el.style.order !== want) reorders.push([l.el, want])
      }

      if (!reorders.length) return
      const composing = !!document.activeElement?.closest?.('[data-slot="composer-root"], textarea, [contenteditable="true"]')
      if (hovering || composing) { deferred = true; return } // never shuffle while pointing or composing
      const items = leaves.map(l => l.el)
      flip(items, () => reorders.forEach(([item, want]) => {
        item.style.order = want
        const row = item.matches('[data-roster-key]') ? item : item.querySelector('[data-roster-key]')
        if (row) appliedOrders.set(row.getAttribute('data-roster-key'), want)
      }), leadKeys)
    }

    function schedule() {
      if (scheduled) return
      scheduled = true
      ctx.setTimeout(scan, 200)
    }

    function restoreCommittedOrders() {
      // Mutation observers run before paint. Repair remounts independently of
      // the debounced status scan and hover guard: this is NOT a new reorder.
      const root = rosterRoot()
      if (!root) return
      for (const row of document.querySelectorAll('[data-roster-key]')) {
        const saved = appliedOrders.get(row.getAttribute('data-roster-key'))
        if (saved === undefined) continue
        let item = row
        while (item.parentElement && item.parentElement !== root && !item.parentElement.hasAttribute('data-hbsc-flat')) item = item.parentElement
        if (!item.parentElement?.hasAttribute('data-hbsc-flat')) continue // section not dissolved yet: next scan
        if (item.style.order !== saved) item.style.order = saved
      }
    }

    // Last bot the user opened (see the data-hbsc-picked CSS). Cleared when another sidebar row
    // (a session or group chat) is opened, so the ring never sits on a bot that is not showing.
    ctx.addEventListener(document, 'click', e => {
      if (e.target?.closest?.('.hbsc-dismiss')) return
      const row = e.target?.closest?.('[data-roster-key]')
      const other = !row && e.target?.closest?.('[data-hssc-state], [role="tab"][data-session-id]')
      if (!row && !other) return
      picked = row ? row.getAttribute('data-roster-key') : null
      if (row && row.getAttribute('data-hbsc-state') === 'needs') {
        // Opening the chat acknowledges THIS reply (bound to its content hash); a new reply re-arms the hop.
        acked[picked] = hash(previewText(row))
        ctx.storage.set('acked', acked)
        row.setAttribute('data-hbsc-ack', '')
      }
      ctx.storage.set('picked', picked)
      schedule()
    }, true)

    const observer = new MutationObserver(muts => {
      restoreCommittedOrders()
      for (const m of muts) {
        if (m.type === 'attributes' && (m.attributeName === 'style' || m.attributeName?.startsWith('data-hbsc'))) continue
        schedule()
        return
      }
    })
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-label', 'style'] })
    ctx.onDispose(() => observer.disconnect())
    ctx.onDispose(() => document.querySelectorAll('[data-hbsc-flat]').forEach(el => { el.removeAttribute('data-hbsc-flat'); for (const c of el.children) c.style.order = '' }), document.querySelectorAll('[data-hbsc-folded]').forEach(el => el.removeAttribute('data-hbsc-folded')))

    // hover guard: rows never move under the pointer; catch up 1s after leaving
    ctx.addEventListener(document, 'pointerover', e => {
      const inRoster = !!e.target?.closest?.('[data-roster-key], .hbsc-dismiss')
      if (inRoster) hovering = true
      else if (hovering) {
        hovering = false
        if (deferred) { deferred = false; ctx.setTimeout(scan, 1000) }
      }
    })

    ctx.addEventListener(document, 'focusout', () => {
      if (deferred) { deferred = false; ctx.setTimeout(scan, 1000) }
    })
    ctx.setInterval(schedule, 15000) // safety net for state changes the observer can miss
    schedule()

    ctx.register({ id: 'counter', area: 'statusBar.left', order: 5, render: () => jsx(CounterChip, {}) })
    ctx.register({ id: 'session-id', area: 'sessionRow.trailing', data: { render: ({ sessionId }) => jsx(SessionIdMarker, { sessionId }) } })

    // ⌘↓ / ⌘↑ step through bot chats in the order shown on screen (cards are
    // reordered with CSS `order`, so DOM order is not visual order).
    ctx.register({ id: 'next-bot', area: 'keybinds', data: { id: 'bots.nextChat', label: 'Next bot chat', category: 'view', defaults: ['mod+down'], run: () => { if (Date.now() - lastStepAt > 300) { lastStepAt = Date.now(); stepBot(1) } } } })
    ctx.register({ id: 'prev-bot', area: 'keybinds', data: { id: 'bots.prevChat', label: 'Previous bot chat', category: 'view', defaults: ['mod+up'], run: () => { if (Date.now() - lastStepAt > 300) { lastStepAt = Date.now(); stepBot(-1) } } } })
    // The app leaves ⌘↑/⌘↓ to text fields (start/end of text); this capture
    // listener takes them back for the chat composer and empty fields.
    const onBotStepKey = (e) => {
      if (!e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
      // The chat composer always switches bots (each chat keeps its own draft, so a
      // half-written message is not lost); other fields only when empty, so ⌘↑/⌘↓
      // still jumps to start/end of text in search boxes and settings.
      const inComposer = !!e.target?.closest?.("[data-slot='composer-rich-input']")
      const editable = !!e.target?.closest?.('textarea, input, [contenteditable="true"], [contenteditable=""]')
      if (editable && !inComposer && !isEmptyEditable(e.target)) return
      // Handle every ⌘↑/⌘↓ here (also outside text fields): otherwise the browser's own
      // ⌘↓ "jump to end" scrolls the sidebar, and the registered keybind could step twice.
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation()
      if (e.repeat && Date.now() - lastStepAt < 140) return
      lastStepAt = Date.now()
      stepBot(e.key === 'ArrowDown' ? 1 : -1)
    }
    window.addEventListener('keydown', onBotStepKey, true)
    ctx.onDispose(() => window.removeEventListener('keydown', onBotStepKey, true))
    // A mouse pick moves the ⌘↑/⌘↓ starting point too.
    const onRowPick = (e) => { if (!e.isTrusted) return; rememberBot(e.target?.closest?.('[data-roster-key]')); const c = e.target?.closest?.("[data-slot='agent-group']"); if (c) lastV1Key = c.getAttribute('aria-label') || '' }
    document.addEventListener('pointerdown', onRowPick, true)
    ctx.onDispose(() => document.removeEventListener('pointerdown', onRowPick, true))

    ctx.onDispose(() => {
      style.remove()
      for (const row of document.querySelectorAll('[data-hssc-state]')) row.removeAttribute('data-hssc-state')
      for (const actions of document.querySelectorAll('[data-hssc-label]')) actions.removeAttribute('data-hssc-label')
      for (const holder of document.querySelectorAll('[data-hssc-summary]')) holder.removeAttribute('data-hssc-summary')
      for (const row of document.querySelectorAll('[data-hbsc-state]')) {
        row.removeAttribute('data-hbsc-dismiss-host')
        row.removeAttribute('data-hbsc-state')
        row.removeAttribute('data-hbsc-ack')
        row.style.removeProperty('--hbsc-jump-delay')
        row.removeAttribute('data-hbsc-moving')
        const item = flowItem(row)
        item.style.order = ''
        item.style.transform = ''
        item.style.zIndex = ''
      }
      for (const line of document.querySelectorAll('[data-hbsc-summary]')) {
        line.removeAttribute('data-hbsc-summary')
        line.removeAttribute('title')
      }
    })
  }
}
