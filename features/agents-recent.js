/**
 * Agents Recent (Hermes v1 redesigned sidebar): the user wants the left "Chats" list to show
 * ONLY the bots (agent cards), with no nested chat threads under them, and the bots sorted
 * most recently active first instead of alphabetically.
 *
 * - Threads: CSS-hides each card's body (`.portal-agent-body-clip`) and its fold caret.
 *   Clicking the card still opens the bot's chat. A search ("dev") still filters cards.
 * - Order: recency per profile from `profiles.list` (last/canonical/worker session
 *   `last_active`), applied as CSS `order` on the card list (React doesn't own `order`).
 *   Cards we have no data for (e.g. another gateway) keep their native order, below.
 * Cmd+K "Sebastian Mode: switch agents recent off" undoes both.
 */
import { host } from '@hermes/plugin-sdk'

const CSS = `
[data-slot="agent-group"] .portal-agent-body-clip,
[data-slot="agent-group"] .portal-agent-collapse { display: none !important; }
[data-ar-list] { display: flex !important; flex-direction: column !important; }
/* no outline on every card (clutter). Cards are plain rounded boxes, 2px apart. */
[data-slot="agent-group"] .portal-agent-outline { display: none !important; }
/* no gradient/brushed-metal texture on the cards, flat fills only. */
[data-slot="agent-group"] [data-slot="agent-heading"]::before { display: none !important; }
/* Even spacing: native puts margin-top on every card but the DOM-first one, which breaks once we reorder. */
[data-ar-list] > [data-slot="agent-group"] { margin: 0 0 6px 0 !important; }
[data-slot="agent-group"] [data-slot="agent-heading"] {
  border-radius: 18px !important; border: none !important; box-shadow: none !important;
  background: #f1f2f4 !important; transition: background-color .45s ease, color .45s ease;
}
[data-slot="agent-group"] [data-slot="agent-heading"]:hover { background: #e9eaed !important; }
/* Needs you: light grey + dark text, word label (never colour alone). */
[data-slot="agent-group"]:has([data-state="needs-input"]) [data-slot="agent-heading"] { background: #d9dbe0 !important; }
[data-slot="agent-group"]:has([data-state="needs-input"]) :is(.portal-agent-name, .portal-agent-subtitle) { color: #1c1e22 !important; }
[data-slot="agent-group"]:has([data-state="needs-input"]) .portal-agent-subtitle::before { content: "Needs you · "; font-weight: 600; }
/* Working: blue with a faint sweep, word label. Needs you wins if both. */
[data-slot="agent-group"]:has(:is([data-state="working"], [data-state="stalled"], [data-state="delegating"], [data-state="background"], [data-working="true"])):not(:has([data-state="needs-input"])) [data-slot="agent-heading"] {
  background: rgb(36,74,138) !important;
}
[data-slot="agent-group"]:has(:is([data-state="working"], [data-state="stalled"], [data-state="delegating"], [data-state="background"], [data-working="true"])):not(:has([data-state="needs-input"])) :is(.portal-agent-name, .portal-agent-subtitle) { color: #fff !important; }
[data-slot="agent-group"]:has(:is([data-state="working"], [data-state="stalled"], [data-state="delegating"], [data-state="background"], [data-working="true"])):not(:has([data-state="needs-input"])) .portal-agent-subtitle::before { content: "Working · "; font-weight: 600; }
@keyframes ar-sweep { from { background-position: 125% 0 } to { background-position: -125% 0 } }
@media (prefers-reduced-motion: reduce) { [data-slot="agent-heading"] { animation: none !important; } }
/* sidebar marbles pulse when the bot wants him: needs an answer, or replied and is unread.
   A soft breathing scale plus an expanding halo ring (motion + ring, not colour alone). */
[data-slot="agent-group"]:has([data-state="needs-input"], [data-state="unread"]) .portal-agent-orb {
  animation: ar-pulse 1.8s cubic-bezier(.4,0,.2,1) infinite; border-radius: 999px; will-change: transform, box-shadow; }
@keyframes ar-pulse {
  0%   { transform: scale(1);    box-shadow: 0 0 0 0 rgba(255,255,255,.6); }
  50%  { transform: scale(1.14); box-shadow: 0 0 0 7px rgba(255,255,255,0); }
  100% { transform: scale(1);    box-shadow: 0 0 0 0 rgba(255,255,255,0); }
}
/* Working bots: the marble turns slowly with a soft glow (calmer than the pulse). */
[data-slot="agent-group"]:has(:is([data-state="working"], [data-state="stalled"], [data-state="delegating"], [data-working="true"])):not(:has([data-state="needs-input"])) .portal-agent-orb {
  animation: ar-turn 6s linear infinite; box-shadow: 0 0 10px rgba(140,170,255,.55); border-radius: 999px; }
@keyframes ar-turn { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { [data-slot="agent-group"] .portal-agent-orb { animation: none !important; } }
/* Open card: black outline (white in dark mode). */
[data-slot="agent-group"][data-ar-picked] [data-slot="agent-heading"] { outline: 2px solid #111 !important; outline-offset: -2px !important; }
:root.dark [data-slot="agent-group"]:not(:has(:is([data-state="working"], [data-state="stalled"], [data-state="delegating"], [data-state="background"], [data-working="true"])), :has([data-state="needs-input"])) [data-slot="agent-heading"] { background: #1f2127 !important; }
:root.dark [data-slot="agent-group"]:has([data-state="needs-input"]) [data-slot="agent-heading"] { background: #565a63 !important; }
:root.dark [data-slot="agent-group"]:has([data-state="needs-input"]) :is(.portal-agent-name, .portal-agent-subtitle) { color: #fff !important; }
:root.dark [data-slot="agent-group"][data-ar-picked] [data-slot="agent-heading"] { outline-color: #fff !important; }
`

const PREVIEW_CSS = `
.portal-agent-avatar:has(.codicon-loading) > .codicon-loading { display: none !important; }
.portal-agent-avatar .ar-orb-hold { width: 100%; height: 100%; }
.portal-agent-subtitle[data-ar-preview] { font-size: 0 !important; }
.portal-agent-subtitle[data-ar-preview]::before { content: attr(data-ar-preview); font-size: 0.75rem; line-height: 1.3; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`
function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '') }

// Newest message excerpt for the card's second line (the user: last message, not the description).
function rowPreview(p) {
  let best = null
  for (const k of ['canonical_session', 'last_session']) {
    const r = p && p[k]
    if (!r || !r.preview) continue
    const t = Number(r.last_active || r.started_at || 0)
    if (!best || t > best.t) best = { t, text: r.preview }
  }
  if (!best) return ''
  return String(best.text).replace(/MEDIA:\S+|\[\[[^\]]*\]\]|[*_`#>]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function rowTime(p) {
  let t = 0
  for (const k of ['canonical_session', 'last_session', 'worker_session']) {
    const s = p && p[k]
    const v = Number((s && (s.last_active || s.started_at)) || 0)
    if (v > t) t = v
  }
  return t
}

export default {
  id: 'agents-recent',
  name: 'Agents Recent',
  register(ctx) {
    let alive = true
    let raf = 0
    let timer = 0
    let recency = new Map() // normalised label/name -> last_active (s)
    let previews = new Map() // normalised label/name -> newest message excerpt

    const style = document.createElement('style')
    style.dataset.agentsRecent = ''
    style.textContent = CSS + PREVIEW_CSS
    document.head.appendChild(style)

    async function refresh() {
      if (!alive) return
      try {
        const res = await host.request('profiles.list', {})
        const list = Array.isArray(res) ? res : (res && (res.profiles || res.rows)) || []
        const m = new Map(), pv = new Map()
        for (const p of list) {
          const t = rowTime(p), text = rowPreview(p)
          for (const key of [p.name, p.display_name, p.ui_meta && p.ui_meta.title]) if (key) {
            m.set(norm(key), Math.max(t, m.get(norm(key)) || 0))
            if (text) pv.set(norm(key), text)
          }
        }
        if (alive) { recency = m; previews = pv; schedule() }
      } catch {}
      if (alive) timer = setTimeout(refresh, 20000)
    }

    // The open card: the last one clicked (mouse or Cmd+Up/Down, which clicks .portal-agent-chat).
    // Native [data-active-agent] can lag or point at another agent, so it is only the fallback.
    let picked = ctx.storage?.get?.('picked') || ''
    const onPick = (e) => {
      const btn = e.target?.closest?.('.portal-agent-chat')
      const card = btn?.closest?.('[data-slot="agent-group"]')
      if (!card) return
      picked = card.getAttribute('aria-label') || ''
      try { ctx.storage?.set?.('picked', picked) } catch {}
      markPicked() // outline moves on the click itself, not after the chat loads
      // While Hermes opens the chat it swaps the marble for a spinner: keep the marble showing.
      const orb = card.querySelector('.portal-agent-avatar .portal-agent-orb, .portal-agent-orb')
      if (orb) card.__arOrb = orb.cloneNode(true)
      holdOrb(card)
      schedule()
    }
    function holdOrb(card) {
      const av = card.querySelector('.portal-agent-avatar')
      if (!av || !card.__arOrb || !av.querySelector('.codicon-loading') || av.querySelector('.ar-orb-hold')) return
      const c = card.__arOrb.cloneNode(true)
      c.classList.add('ar-orb-hold')
      av.appendChild(c)
    }
    const holdMo = new MutationObserver(() => {
      for (const card of document.querySelectorAll('[data-slot="agent-group"]')) if (card.__arOrb) holdOrb(card)
    })
    holdMo.observe(document.body, { childList: true, subtree: true })
    ctx.onDispose(() => holdMo.disconnect())
    document.addEventListener('click', onPick, true)
    ctx.onDispose(() => document.removeEventListener('click', onPick, true))

    function markPicked() {
      const cards = [...document.querySelectorAll('[data-slot="agent-group"]')]
      let target = picked && cards.find(c => c.getAttribute('aria-label') === picked)
      if (!target) target = cards.find(c => c.querySelector('[data-active-agent]'))
      for (const c of cards) {
        if (c === target) { if (!c.hasAttribute('data-ar-picked')) c.setAttribute('data-ar-picked', '') }
        else if (c.hasAttribute('data-ar-picked')) c.removeAttribute('data-ar-picked')
      }
    }

    function cardTime(card) {
      const label = (card.getAttribute('aria-label') || '').split(' · ')[0]
      const name = card.querySelector('.portal-agent-name')?.textContent || label
      return recency.get(norm(label)) ?? recency.get(norm(name)) ?? null
    }

    function applyPreviews() {
      for (const card of document.querySelectorAll('[data-slot="agent-group"]')) {
        const sub = card.querySelector('.portal-agent-subtitle')
        if (!sub) continue
        const label = (card.getAttribute('aria-label') || '').split(' · ')[0]
        const name = card.querySelector('.portal-agent-name')?.textContent || label
        // Live states (Working / Needs you) keep Hermes's own status line.
        const live = card.querySelector('[data-working="true"], [data-state="needs-input"], [data-state="working"]')
        const text = live ? '' : (previews.get(norm(label)) ?? previews.get(norm(name)) ?? '')
        if (text) {
          if (sub.getAttribute('data-ar-preview') !== text) sub.setAttribute('data-ar-preview', text)
        } else if (sub.hasAttribute('data-ar-preview')) sub.removeAttribute('data-ar-preview')
      }
    }

    function apply() {
      if (!alive) return
      markPicked()
      applyPreviews()
      const parents = new Set()
      document.querySelectorAll('[data-slot="agent-group"]').forEach(c => c.parentElement && parents.add(c.parentElement))
      for (const parent of parents) {
        if (!parent.hasAttribute('data-ar-list')) parent.setAttribute('data-ar-list', '')
        const kids = [...parent.children]
        const cards = kids.filter(k => k.getAttribute('data-slot') === 'agent-group')
        const firstIdx = kids.indexOf(cards[0])
        const ranked = cards
          .map((c, i) => ({ c, i, t: cardTime(c) }))
          .sort((a, b) => (b.t ?? -1) - (a.t ?? -1) || a.i - b.i)
        const rank = new Map(ranked.map((r, n) => [r.c, n]))
        kids.forEach((k, i) => {
          let o
          if (rank.has(k)) o = 1000 + rank.get(k)
          else o = i < firstIdx ? i : 100000 + i
          const v = String(o)
          if (k.style.order !== v) k.style.order = v
        })
      }
    }

    function schedule() {
      if (!alive || raf) return
      raf = setTimeout(() => { raf = 0; apply() }, 400)
    }

    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true })
    refresh()
    apply()

    ctx.onDispose(() => {
      alive = false
      mo.disconnect()
      if (raf) clearTimeout(raf)
      clearTimeout(timer)
      style.remove()
      document.querySelectorAll('[data-ar-picked]').forEach(c => c.removeAttribute('data-ar-picked'))
      document.querySelectorAll('[data-ar-preview]').forEach(c => c.removeAttribute('data-ar-preview'))
      document.querySelectorAll('[data-ar-list]').forEach(p => {
        p.removeAttribute('data-ar-list')
        ;[...p.children].forEach(k => { k.style.order = '' })
      })
    })
  }
}
