/**
 * Hide Tool Calls — Grokbot-style working buddy for Hermes Desktop.
 *
 * Always on. In every chat, a turn's tool calls and "thinking" are folded away:
 *  - while the bot works, a pill with a small copy of its sidebar avatar
 *    looking around and "Working…" sits where the steps start;
 *  - when it's done, the same pill reads "✓ 7 steps ▸".
 * Click the pill to unfold that turn's steps right underneath it (indented,
 * like the inside of the pill); click again to fold them.
 *
 * While working, the pill can say what is going on in 2 to 6 words ("Checking
 * Sebastian's disk"), written by Claude Haiku from the visible tool rows (redacted,
 * ~600 chars). "Working…" is the instant fallback and stays if anything fails.
 *
 * Never folded: approval prompts and clarify questions, so a bot can't stall
 * on an invisible prompt. Display-only: no bot or Hermes config changes.
 *
 * Escape hatch: ⌘⇧Y (Settings → Keyboard, "Show / fold all steps") unfolds
 * every turn in every chat until pressed again.
 */
import { host } from '@hermes/plugin-sdk'

const ID = 'hide-tool-calls'
const STYLE_ID = 'hermes-hide-tool-calls-style'
const SHOW_ALL = 'htc-show-all'
const GROUP = "[data-slot='aui_message-group']"
const ACTIVITY = "[data-slot='aui_turn-activity']"
const KEEP = ":has([data-slot^='tool-approval'], [data-slot='clarify-inline'])"
const STEP = `[data-slot='tool-block']:not(${KEEP})`
const FOLDABLE = `${STEP}, [data-slot='aui_thinking-disclosure'], [data-slot='aui_reasoning-text']`
const FOLDED = `html:not(.${SHOW_ALL}) ${GROUP}:not([data-htc-open])`
// Desktop's own "this reply is still being written" flag (assistant-message.tsx StreamingMarker).
const RUNNING = "[data-slot='aui_message-streaming-marker'][data-message-streaming='true']"
const BUSY = `${GROUP}:has(${RUNNING})`

const CSS = `
${FOLDED} :is(${FOLDABLE}) { display: none !important; }

/* While a turn runs, the pill (bot face + "Working…") replaces Desktop's own wait
   indicators. The stock activity row only shows during quiet gaps (a running tool
   narrates itself, and that tool row is folded here), so we key off the streaming flag. */
${BUSY} :is(${ACTIVITY}, [data-slot='aui_response-loading']) { display: none !important; }

/* One pill per turn, sitting where the steps start: "Working…" while the turn runs,
   "✓ N steps" after. Clicking it unfolds the steps right underneath it. */
.htc-pill {
  display: inline-flex; align-items: center; gap: 8px; cursor: pointer; user-select: none;
  color: var(--muted-foreground, #6f6c66); font-size: 14px; line-height: 22px;
  border-radius: 999px; padding: 4px 12px 4px 4px; margin: 4px 0; width: fit-content;
  transition: background-color .15s;
}
.htc-pill { max-width: 100%; box-sizing: border-box; }
.htc-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.htc-pill[data-mode='done'] { gap: 6px; font-size: 12px; padding-left: 6px; }
.htc-pill:hover { background: color-mix(in srgb, var(--foreground, #161616) 7%, transparent); }
.htc-chev { font-size: 10px; opacity: .7; display: inline-block; transition: transform .15s; }
${GROUP}[data-htc-open] .htc-chev, html.${SHOW_ALL} .htc-chev { transform: rotate(90deg); }
/* Unfolded steps read as the inside of the pill: indented under it with a guide line. */
${GROUP}[data-htc-open] :is(${FOLDABLE}) {
  margin-left: 12px !important; padding-left: 12px !important;
  border-left: 2px solid var(--border, #cdcac4) !important;
}

.htc-face {
  width: 33px; height: 33px; flex: none; display: inline-block; overflow: visible; border-radius: 30%;
  animation: htc-look 3.2s ease-in-out infinite; transform-origin: 50% 80%;
}
/* Sidebar: a busy bot's avatar dances. Three triggers, any one is enough:
   Desktop's own mood attribute, bot-status-cards' "work" state, or the open
   chat streaming (html[data-htc-busy]) for the selected bot's card. */
[data-roster-key] svg:is([data-hb-mood='work'], [data-hb-mood='think']),
[data-roster-key][data-hbsc-state='work'] :is(svg[data-bot-face], img),
[data-hbsc-state='work'] [data-roster-key] :is(svg[data-bot-face], img),
html[data-htc-busy] [data-roster-key]:is([data-hbsc-picked], [class*='row-active-background']) :is(svg[data-bot-face], img),
html[data-htc-busy] :is([data-hbsc-picked], [class*='row-active-background']) [data-roster-key] :is(svg[data-bot-face], img) {
  animation: htc-dance 1.1s ease-in-out infinite !important; transform-origin: 50% 90%; overflow: visible;
}

/* Self-improvement review notices: hidden. The bot "powers up" instead. */
[data-slot='aui_system-message-root']:has(> .tool-memory-legendary-glyph) { display: none !important; }
[data-htc-power] { position: relative; overflow: visible !important; cursor: pointer; }
[data-htc-power] > :is(svg, img) { animation: htc-charge .45s ease-in-out 6 !important; }
[data-htc-power]::before, [data-htc-power]::after {
  content: ''; position: absolute; left: 50%; top: 50%; width: 142%; height: 142%;
  translate: -50% -50%; border-radius: 50%; pointer-events: none; z-index: 2;
  background: repeating-conic-gradient(from 0deg, #f5c84c 0deg 10deg, transparent 10deg 30deg);
  -webkit-mask: radial-gradient(circle, transparent 56%, #000 59%, #000 78%, transparent 81%);
          mask: radial-gradient(circle, transparent 56%, #000 59%, #000 78%, transparent 81%);
  animation: htc-rays .9s ease-out infinite;
}
[data-htc-power]::after { background: repeating-conic-gradient(from 15deg, #fff3c4 0deg 6deg, transparent 6deg 30deg); animation-delay: .45s; }
@keyframes htc-rays { 0% { scale: .55; opacity: 0; } 25% { opacity: 1; } 100% { scale: 1.15; opacity: 0; } }
@keyframes htc-charge { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4) drop-shadow(0 0 6px #f5c84c); } }
.htc-power-tip {
  position: fixed; z-index: 99999; max-width: 300px; padding: 8px 11px; border-radius: 12px;
  background: var(--popover, #1f2127); color: var(--popover-foreground, #f1f1f1);
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent); box-shadow: 0 8px 24px rgba(0,0,0,.28);
  font: 12px/1.4 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; pointer-events: none;
  animation: htc-tip-in .15s ease-out;
}
.htc-power-tip b { display: block; font-weight: 600; margin-bottom: 2px; }
@keyframes htc-tip-in { from { opacity: 0; translate: 0 4px; } }
@media (prefers-reduced-motion: reduce) { [data-htc-power]::before, [data-htc-power]::after, [data-htc-power] > :is(svg, img) { animation: none !important; } }
@keyframes htc-dance {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  20%      { transform: translateY(-3px) rotate(-12deg); }
  40%      { transform: translateY(0) rotate(0deg) scaleY(.94); }
  60%      { transform: translateY(-3px) rotate(12deg); }
  80%      { transform: translateY(0) rotate(0deg) scaleY(.94); }
}
@media (prefers-reduced-motion: reduce) { [data-roster-key] :is(svg[data-bot-face], img) { animation: none !important; } }
.htc-face > *, .htc-face svg, .htc-face img { width: 33px !important; height: 33px !important; display: block; }
/* The bot's marble while it works: hypnotic and smooth. The marble turns slowly and steadily,
   a soft iridescent swirl turns the other way over it, two glows orbit inside on smooth GPU
   transforms, and the whole thing breathes gently. Only transform/opacity animate (no jank). */
.htc-face.htc-marble { width: 30px; height: 30px; border-radius: 50%; overflow: hidden; position: relative;
  animation: htc-breathe 4.8s ease-in-out infinite; isolation: isolate; transform: translateZ(0);
  box-shadow: 0 0 12px rgba(160,140,255,.25), inset 0 0 6px rgba(255,255,255,.18); }
.htc-face.htc-marble > :not(.htc-blob):not(.htc-swirl) { width: 30px !important; height: 30px !important; min-width: 30px;
  border-radius: 50%; display: block; position: relative; overflow: hidden; animation: htc-spin 18s linear infinite; will-change: transform; }
.htc-face.htc-marble .htc-swirl { position: absolute; inset: -30%; border-radius: 50%; pointer-events: none; mix-blend-mode: soft-light;
  background: conic-gradient(from 0deg, rgba(255,80,220,.9), rgba(80,200,255,.9), rgba(140,255,170,.8), rgba(255,210,80,.9), rgba(255,80,220,.9));
  filter: blur(4px); animation: htc-spin 11s linear infinite reverse; will-change: transform; opacity: .85; }
.htc-face.htc-marble .htc-blob { position: absolute; left: 50%; top: 50%; width: 60%; height: 60%; margin: -30% 0 0 -30%;
  border-radius: 50%; filter: blur(5px); mix-blend-mode: screen; opacity: .6; pointer-events: none; will-change: transform; }
.htc-face.htc-marble .htc-blob.b1 { background: radial-gradient(circle, #ff6ad5 0%, transparent 70%); animation: htc-orbit 7s linear infinite; }
.htc-face.htc-marble .htc-blob.b2 { background: radial-gradient(circle, #5ee7ff 0%, transparent 70%); animation: htc-orbit 9.5s linear infinite reverse; }
@keyframes htc-spin { to { transform: rotate(360deg); } }
@keyframes htc-orbit {
  from { transform: rotate(0deg) translateX(7px) rotate(0deg) scale(1); }
  50%  { transform: rotate(180deg) translateX(9px) rotate(-180deg) scale(1.15); }
  to   { transform: rotate(360deg) translateX(7px) rotate(-360deg) scale(1); }
}
@keyframes htc-breathe { 0%, 100% { transform: translateZ(0) scale(1); } 50% { transform: translateZ(0) scale(1.07); } }
@media (prefers-reduced-motion: reduce) { .htc-face.htc-marble, .htc-face.htc-marble * { animation: none !important; } }
@keyframes htc-look {
  0%, 18%   { transform: translateX(0) rotate(0deg); }
  26%, 42%  { transform: translateX(-3px) rotate(-8deg); }
  50%, 58%  { transform: translateX(0) rotate(0deg) translateY(-1.5px); }
  66%, 82%  { transform: translateX(3px) rotate(8deg); }
  90%, 100% { transform: translateX(0) rotate(0deg); }
}
.htc-dots span { display: inline-block; animation: htc-dot 1.2s ease-in-out infinite; }
.htc-dots span:nth-child(2) { animation-delay: .15s; }
.htc-dots span:nth-child(3) { animation-delay: .3s; }
@keyframes htc-dot { 0%, 60%, 100% { transform: translateY(0); opacity: .45; } 30% { transform: translateY(-3px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .htc-face, .htc-dots span, [data-roster-key] svg[data-hb-mood] { animation: none; } }
`

// The open bot's sidebar row: the app marks it active; on remote gateways
// bot-status-cards' click-tracked [data-hbsc-picked] stands in.
function activeAvatar() {
  const row = document.querySelector('[data-roster-key][class*="ui-row-active-background"]') ||
    document.querySelector('[data-roster-key][data-hbsc-picked]')
  const visible = !!(row && row.getClientRects().length && row.getBoundingClientRect().width > 40)
  // Sidebar closed: the row is gone or generic, so use the bot-name pill's face (bot-name-pill
  // caches each bot's real face by name). Dec 1: "Working…" showed the blue fallback robot.
  const pillFace = document.querySelector('.hbn-pill .hbn-face svg, .hbn-pill .hbn-face img')
  // Hermes v1: the open bot's "marble" from its sidebar card (agents-recent marks it) or the
  // chat's name pill. Without these the pill fell back to the old blue robot head.
  const card = document.querySelector('[data-slot="agent-group"][data-ar-picked]')
  // v1 marbles are <span class="portal-agent-orb"> (art layers as spans), not img/svg.
  const marble = document.querySelector('.chat-agent-chip-avatar .portal-agent-orb')
    || card?.querySelector('.portal-agent-orb')
    || document.querySelector('.chat-agent-chip-avatar img, .chat-agent-chip-avatar svg')
  const face = marble || (visible && row.querySelector('svg, img')) || pillFace || row?.querySelector('svg, img') || null
  const key = row?.getAttribute('data-roster-key') || (card?.getAttribute('aria-label') || '').split(' · ')[0] || ''
  return { key, face, marble: !!marble }
}

function fallbackFace() {
  // No marble found to copy: a generic marble, never the old robot head.
  const m = document.createElement('span')
  m.style.cssText = 'display:block;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd23f,#9b5de5 55%,#00bbf9)'
  return m
}

// Open state lives in a data attribute: React never touches unknown data-*
// on the turn row, so re-renders don't fold a turn the user just opened.
function onClick(ev) {
  ev.preventDefault()
  ev.stopPropagation()
  const g = ev.currentTarget.closest(GROUP)
  if (!g) return
  if (g.hasAttribute('data-htc-open')) g.removeAttribute('data-htc-open')
  else g.setAttribute('data-htc-open', '')
}

function chevron() {
  const c = document.createElement('span')
  c.className = 'htc-chev'
  c.textContent = '▸'
  return c
}

function face() {
  const { key, face, marble } = activeAvatar()
  const holder = document.createElement('span')
  holder.className = 'htc-face htc-marble'
  holder.dataset.bot = key
  let node = face ? face.cloneNode(true) : fallbackFace()
  if (face && face.classList?.contains('portal-agent-orb')) {
    // The orb's layers are styled by sidebar CSS that may not apply here: pin them inline.
    const srcArt = face.querySelector('.portal-agent-orb-art')
    const art = node.querySelector('.portal-agent-orb-art')
    if (srcArt && art) {
      const cs = getComputedStyle(srcArt)
      art.style.cssText += `;position:absolute;inset:0;width:100%;height:100%;background-size:${cs.backgroundSize};background-repeat:no-repeat;border-radius:50%`
    }
    node.querySelector('.portal-agent-orb-tint')?.remove()
  }
  holder.appendChild(node)
  { const sw = document.createElement('span'); sw.className = 'htc-swirl'; holder.appendChild(sw) }
  for (const b of ['b1', 'b2']) { const d = document.createElement('span'); d.className = 'htc-blob ' + b; holder.appendChild(d) }
  return holder
}


// ---- Live summary: "Working…" becomes 2 to 6 words about what the bot is doing.
// Input is only the visible text of the folded tool rows, redacted and cut to ~600
// chars. One Haiku request per turn at most every 8s, and only when the rows changed.
// The "working_summary" task is pinned to Claude Haiku in the default profile's
// config.yaml (auxiliary.working_summary); llm.oneshot has no per-call model argument.
const SUM_TASK = 'working_summary'
const SUM_GAP_MS = 8000
const SUM_MAX_CHARS = 600
const SUM_STEPS = 6
const SUM_PROMPT = 'In 3 to 8 plain English words, name the RESULT the assistant is working toward for the user, ' +
  'not the action it is taking right now. Say what will be different when it is done, e.g. ' +
  '"Getting your marbles into the working bubble" or "Making the sidebar sort by newest". ' +
  'Base it on the user request; the steps are only context. No tool names, no code, no file names, ' +
  'no quotes, no punctuation at the end. Start with a verb in -ing form.'
const SECRETS = [
  [/\b\d{8,10}:[A-Za-z0-9_-]{30,}/g, '[token]'],
  [/\b(?:sk|pk|rk)-[A-Za-z0-9_-]{12,}/g, '[key]'],
  [/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}/g, '[key]'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, '[key]'],
  [/\bAIza[0-9A-Za-z_-]{20,}/g, '[key]'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, '[key]'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+\/=-]{8,}/gi, '$1 [token]'],
  [/(:\/\/)[^\s\/:@]+:[^\s\/@]+@/g, '$1[login]@'],
  [/\b(pass(?:word|wd)?|pwd|secret|token|api[_-]?key|auth(?:orization)?)(\s*[=:]\s*)("[^"]*"|'[^']*'|\S+)/gi, '$1$2[hidden]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g, '[email]'],
  [/\b[0-9a-fA-F]{32,}\b/g, '[hex]'],
  [/[A-Za-z0-9+\/_-]{40,}={0,2}/g, '[blob]'],
  [/\+?\d[\d\s().-]{7,}\d/g, '[number]']
]
function redact(text) {
  let out = String(text || '')
  for (const [re, to] of SECRETS) out = out.replace(re, to)
  return out
}
function hash(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(36) + ':' + str.length
}
// Visible text of the turn's folded tool rows (newest SUM_STEPS), redacted before it is trimmed.
function summaryInput(g) {
  const rows = [...g.querySelectorAll(STEP)].slice(-SUM_STEPS)
  const lines = []
  for (const el of rows) {
    const t = redact((el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 2000)).slice(0, 120).trim()
    if (t) lines.push('- ' + t)
  }
  // The goal comes from what the user asked: the last user message before this turn.
  let ask = ''
  for (const u of document.querySelectorAll("[data-slot='aui_user-message-root']")) {
    if (u.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING) ask = u.textContent || ''
  }
  ask = redact(ask.replace(/\s+/g, ' ').trim()).slice(0, 300)
  const all = lines.join('\n')
  const steps = all.length > SUM_MAX_CHARS ? all.slice(-SUM_MAX_CHARS) : all
  if (!steps && !ask) return ''
  return (ask ? 'User request: ' + ask + '\n' : '') + 'Recent steps:\n' + steps
}
// Haiku's answer -> a short label, or '' when it is not usable (caller keeps "Working…").
function cleanSummary(raw) {
  let t = String(raw || '').split('\n').map(x => x.trim()).find(Boolean) || ''
  t = t.replace(/^[\s"'`“”‘’*_#>-]+/, '').replace(/[\s"'`“”‘’*_.!?…:;,]+$/, '').replace(/\s+/g, ' ')
  const words = t.split(' ').filter(Boolean).length
  if (!t || words < 2 || words > 8 || t.length > 70 || /[—–]/.test(t)) return ''
  return t[0].toUpperCase() + t.slice(1)
}

let sum = null
function makeSummarizer(onChange) {
  const cache = new Map() // input hash -> label ('' when Haiku's answer was unusable)
  const groups = new WeakMap()
  const timers = new Set()
  let dead = false

  function fire(g, st) {
    if (dead || !g.isConnected || !g.querySelector(RUNNING)) return
    const h = st.h, input = st.input
    st.last = Date.now()
    st.busy = true
    Promise.resolve()
      .then(() => host.request('llm.oneshot', {
        profile: 'default', task: SUM_TASK, temperature: 0.2, max_tokens: 24, instructions: SUM_PROMPT, input
      }))
      .then(res => {
        const label = cleanSummary(typeof res === 'string' ? res : res?.text)
        if (cache.size > 200) cache.clear()
        cache.set(h, label)
        if (!dead && label && label !== st.shown) { st.shown = label; onChange() }
      })
      .catch(() => { /* gateway/model hiccup: the pill keeps what it shows */ })
      .finally(() => {
        st.busy = false
        if (!dead && st.h !== h) schedule(g, st)
      })
  }
  function schedule(g, st) {
    if (dead || st.timer || st.busy) return
    const t = setTimeout(() => { timers.delete(t); st.timer = null; fire(g, st) }, Math.max(0, st.last + SUM_GAP_MS - Date.now()))
    st.timer = t
    timers.add(t)
  }
  return {
    // Label for a running turn ('' = show plain "Working…"). Never blocks: a miss schedules a request.
    textFor(g) {
      if (dead) return ''
      let st = groups.get(g)
      if (!st) groups.set(g, st = { shown: '', h: '', input: '', last: 0, timer: null, busy: false })
      const input = summaryInput(g)
      if (!input) return st.shown
      const h = hash(input)
      if (h === st.h) return st.shown
      st.h = h; st.input = input
      if (!cache.has(h)) schedule(g, st)
      else if (!st.shown && cache.get(h)) st.shown = cache.get(h)
      return st.shown
    },
    dispose() {
      dead = true
      for (const t of timers) clearTimeout(t)
      timers.clear()
      cache.clear()
    }
  }
}

const HTC_INST = Math.random().toString(36).slice(2, 7)
function setLabel(label, text) {
  label.dataset.inst = HTC_INST
  label.replaceChildren()
  label.append(text || 'Working')
  const dots = document.createElement('span')
  dots.className = 'htc-dots'
  dots.innerHTML = '<span>.</span><span>.</span><span>.</span>'
  label.append(dots)
}

let lastWorking = { text: '', at: 0 }

function setMode(pill, mode, steps, summary) {
  const text = steps ? `${steps} step${steps === 1 ? '' : 's'}` : 'Thought it through'
  const bot = activeAvatar().key
  const sig = mode === 'working' ? `working:${bot}` : `done:${text}`
  // v1 re-renders the turn's group element, so the summarizer's per-element memory resets and
  // briefly answers '' ("Working…"): that made the label flip back and forth. Never step back
  // from a real summary to the bare fallback on the same working pill.
  if (mode === 'working') {
    // React also recreates the pill itself, so remember the last real summary outside the DOM.
    if (summary) lastWorking = { text: summary, at: Date.now() }
    else if (lastWorking.text && Date.now() - lastWorking.at < 90000) summary = lastWorking.text
  }
  if (pill.dataset.sig === sig) {
    // Same working pill: only the words change (keeps the face and its animation).
    if (mode === 'working' && (pill.dataset.sum || '') !== (summary || '')) {
      pill.dataset.sum = summary || ''
      const label = pill.querySelector('.htc-label')
      if (label) setLabel(label, summary)
    }
    return
  }
  pill.dataset.sig = sig
  pill.dataset.mode = mode
  pill.dataset.sum = mode === 'working' ? summary || '' : ''
  pill.replaceChildren()
  if (mode === 'working') {
    const label = document.createElement('span')
    label.className = 'htc-label'
    setLabel(label, summary)
    pill.append(face(), label, chevron())
    pill.title = 'Show or hide what the bot is doing'
  } else {
    const label = document.createElement('span')
    label.textContent = text
    pill.append('✓', label, chevron())
    pill.title = 'Show or hide the steps'
  }
}

// The pill sits just before the turn's first step, so unfolding shows the steps
// directly under it. Before the first step exists it waits at the bottom of the
// turn (last child of the group row: React renders a single child there and never
// appends after it).
// Moving or re-creating the pill restarts its CSS animations, which made the marble start and
// stop. Pin every animation to the wall clock (negative delay = elapsed % period), so a restart
// resumes exactly where the motion was: seamless.
const PHASES = [['.htc-face.htc-marble', 4800], ['.htc-face.htc-marble > :not(.htc-blob):not(.htc-swirl)', 18000],
  ['.htc-swirl', 11000], ['.htc-blob.b1', 7000], ['.htc-blob.b2', 9500]]
function syncPhase(pill) {
  const now = performance.now()
  for (const [sel, period] of PHASES) {
    const els = pill.matches?.(sel) ? [pill] : pill.querySelectorAll(sel)
    for (const el of els) el.style.animationDelay = `-${Math.round(now % period)}ms`
  }
}

function decorateGroup(g) {
  const running = !!g.querySelector(RUNNING)
  const items = g.querySelectorAll(FOLDABLE)
  let pill = g.querySelector('.htc-pill')
  if (!items.length && !running) { pill?.remove(); return }
  if (!pill) {
    pill = document.createElement('span')
    pill.className = 'htc-pill'
    pill.addEventListener('click', onClick)
  }
  setMode(pill, running ? 'working' : 'done', g.querySelectorAll(STEP).length, running && sum ? sum.textFor(g) : '')
  let moved = !pill.isConnected
  if (items.length) {
    if (items[0].previousElementSibling !== pill) { items[0].parentNode.insertBefore(pill, items[0]); moved = true }
  } else if (g.lastElementChild !== pill) {
    g.appendChild(pill); moved = true
  }
  if (moved || pill.dataset.phased !== pill.dataset.sig) { pill.dataset.phased = pill.dataset.sig; syncPhase(pill) }
}


// ---- Power-up: a new self-improvement review makes the open bot's sidebar
// avatar radiate for ~3s (the notice row itself is hidden). Clicking the bot
// while it glows shows what it learned.
const REVIEW = "[data-slot='aui_system-message-root']:has(> .tool-memory-legendary-glyph)"
const seenReviews = new WeakSet()
let reviewsPrimed = false
function activeAvatarHost() {
  const row = document.querySelector('[data-roster-key][data-hbsc-picked], [data-roster-key][class*="row-active-background"]')
    || document.querySelector('[data-hbsc-picked] [data-roster-key], [class*="row-active-background"] [data-roster-key]')
  const face = row?.querySelector('svg[data-bot-face], img')
  return face?.parentElement || null
}
function reviewText(el) {
  const label = el.querySelector('.tool-memory-legendary-title')?.textContent?.trim() || 'Learned something'
  const detail = el.querySelector('.tool-memory-legendary-meta')?.textContent?.trim() || ''
  return { label, detail }
}
function powerUp(info) {
  const host = activeAvatarHost()
  if (!host) return
  host.setAttribute('data-htc-power', '')
  host.__htcPower = info
  clearTimeout(host.__htcPowerT)
  host.__htcPowerT = setTimeout(() => { host.removeAttribute('data-htc-power') }, 3200)
}
function scanReviews() {
  for (const el of document.querySelectorAll(REVIEW)) {
    if (seenReviews.has(el)) continue
    seenReviews.add(el)
    if (reviewsPrimed) powerUp(reviewText(el))
  }
  reviewsPrimed = true
}
function onPowerClick(e) {
  const host = e.target.closest?.('[data-htc-power]')
  if (!host || !host.__htcPower) return
  document.querySelectorAll('.htc-power-tip').forEach(t => t.remove())
  const tip = document.createElement('div')
  tip.className = 'htc-power-tip'
  const b = document.createElement('b'); b.textContent = '✨ ' + host.__htcPower.label
  tip.appendChild(b)
  if (host.__htcPower.detail) tip.appendChild(document.createTextNode(host.__htcPower.detail))
  const r = host.getBoundingClientRect()
  tip.style.left = Math.round(r.right + 10) + 'px'
  tip.style.top = Math.round(r.top - 4) + 'px'
  document.body.appendChild(tip)
  setTimeout(() => tip.remove(), 6000)
}

function decorate() {
  for (const g of document.querySelectorAll(GROUP)) decorateGroup(g)
  scanReviews()
  // Lets the sidebar card of the open chat's bot dance while it streams.
  const busy = !!document.querySelector(RUNNING)
  if (busy !== document.documentElement.hasAttribute('data-htc-busy')) document.documentElement.toggleAttribute('data-htc-busy', busy)
}

export default {
  id: ID,
  name: 'Hide Tool Calls',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    const root = document.documentElement
    root.classList.remove('htc-hidden') // left over from the old on/off version
    root.classList.toggle(SHOW_ALL, !!ctx.storage.get('showAll', false))
    ctx.register({
      id: 'toggle', area: 'keybinds',
      data: {
        id: 'view.toggleToolCalls', label: 'Show / fold all steps', category: 'view', defaults: ['mod+shift+y'],
        run: () => { const on = !root.classList.contains(SHOW_ALL); ctx.storage.set('showAll', on); root.classList.toggle(SHOW_ALL, on) }
      }
    })

    // Our own DOM edits would retrigger the observer; pause it while decorating.
    // One live copy only: a hot reload whose dispose raced a queued frame used to leave the old
    // copy decorating too, so two copies wrote different labels into the same pill (flicker).
    const token = Math.random().toString(36).slice(2)
    window.__htcLive = token
    let dead = false
    const live = () => !dead && window.__htcLive === token
    let queued = false
    const observer = new MutationObserver(() => {
      if (queued || !live()) { if (!live()) observer.disconnect(); return }
      queued = true
      requestAnimationFrame(() => { queued = false; observer.disconnect(); if (!live()) return; decorate(); watch() })
    })
    const watch = () => observer.observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['data-state', 'data-slot', 'data-message-streaming', 'class', 'data-hbsc-picked']
    })
    document.addEventListener('click', onPowerClick, true)
    const refresh = () => { observer.disconnect(); if (!live()) return; decorate(); watch() }
    sum = makeSummarizer(() => { if (sum === mine) refresh() })
    const mine = sum
    decorate()
    watch()

    ctx.onDispose(() => {
      dead = true
      if (window.__htcLive === token) window.__htcLive = null
      mine.dispose()
      if (sum === mine) sum = null
      document.removeEventListener('click', onPowerClick, true)
      document.querySelectorAll('.htc-power-tip').forEach(el => el.remove())
      document.querySelectorAll('[data-htc-power]').forEach(el => el.removeAttribute('data-htc-power'))
      observer.disconnect()
      style.remove()
      root.classList.remove(SHOW_ALL)
      document.querySelectorAll('.htc-pill').forEach(el => el.remove())
      document.querySelectorAll('[data-htc-open]').forEach(el => el.removeAttribute('data-htc-open'))
    })
  }
}
