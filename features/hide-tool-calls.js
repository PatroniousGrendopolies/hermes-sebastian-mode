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
 * Never folded: approval prompts and clarify questions, so a bot can't stall
 * on an invisible prompt. Display-only: no bot or Hermes config changes.
 *
 * Escape hatch: ⌘⇧Y (Settings → Keyboard, "Show / fold all steps") unfolds
 * every turn in every chat until pressed again.
 */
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
  return { key: row?.getAttribute('data-roster-key') || '', face: row?.querySelector('svg, img') }
}

function fallbackFace() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', '0 0 22 22')
  s.innerHTML = '<rect x="1" y="3" width="20" height="17" rx="6" fill="#1f8fff"/><circle cx="8" cy="11" r="2" fill="#fff"/><circle cx="14" cy="11" r="2" fill="#fff"/><rect x="10" y="0" width="2" height="4" rx="1" fill="#1f8fff"/>'
  return s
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
  const { key, face } = activeAvatar()
  const holder = document.createElement('span')
  holder.className = 'htc-face'
  holder.dataset.bot = key
  holder.appendChild(face ? face.cloneNode(true) : fallbackFace())
  return holder
}

function setMode(pill, mode, steps) {
  const text = steps ? `${steps} step${steps === 1 ? '' : 's'}` : 'Thought it through'
  const bot = activeAvatar().key
  const sig = mode === 'working' ? `working:${bot}` : `done:${text}`
  if (pill.dataset.sig === sig) return
  pill.dataset.sig = sig
  pill.dataset.mode = mode
  pill.replaceChildren()
  if (mode === 'working') {
    const label = document.createElement('span')
    label.innerHTML = 'Working<span class="htc-dots"><span>.</span><span>.</span><span>.</span></span>'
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
  setMode(pill, running ? 'working' : 'done', g.querySelectorAll(STEP).length)
  if (items.length) {
    if (items[0].previousElementSibling !== pill) items[0].parentNode.insertBefore(pill, items[0])
  } else if (g.lastElementChild !== pill) {
    g.appendChild(pill)
  }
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
    let queued = false
    const observer = new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => { queued = false; observer.disconnect(); decorate(); watch() })
    })
    const watch = () => observer.observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['data-state', 'data-slot', 'data-message-streaming', 'class', 'data-hbsc-picked']
    })
    document.addEventListener('click', onPowerClick, true)
    decorate()
    watch()

    ctx.onDispose(() => {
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
