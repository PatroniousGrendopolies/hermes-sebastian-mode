/**
 * Gateway Order: in the Bots list, lift one gateway section above another.
 * Desktop sorts gateway sections alphabetically by label; this only sets
 * CSS `order` on the section wrappers (React doesn't own it), so nothing else moves:
 * Group chats stay first, the Hidden section stays last.
 */
// CONFIG: matched against the gateway section's header label in the Bots list.
// Defaults to a generic example ("My Bot" lifted above "Local"); change to your own gateway names.
const CONFIG = {
  first: /my\s*bot/i,  // section to lift
  before: /local/i     // ...to just above this one
}
const FIRST = CONFIG.first
const BEFORE = CONFIG.before

function label(section) {
  const btn = section.querySelector(':scope > button, :scope > div > button, button[aria-expanded]')
  return (btn?.textContent || '').trim()
}

function apply() {
  const grid = document.querySelector("[data-slot='bots-roster'] > div")
  if (!grid) return
  const kids = [...grid.children]
  const first = kids.find(k => FIRST.test(label(k)))
  const before = kids.find(k => BEFORE.test(label(k)))
  kids.forEach((k, i) => { const o = String(i * 20000); if (k.style.order !== o) k.style.order = o }) // x10000: bot-status-cards orders rows inside dissolved sections between these
  if (first && before) {
    const o = String(kids.indexOf(before) * 20000 - 10000)
    if (first.style.order !== o) first.style.order = o
  }
}

export default {
  id: 'gateway-order',
  name: 'Gateway Order',
  register(ctx) {
    let raf = 0
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply() }) }
    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true })
    apply()
    ctx.onDispose(() => {
      mo.disconnect()
      if (raf) cancelAnimationFrame(raf)
      const grid = document.querySelector("[data-slot='bots-roster'] > div")
      if (grid) [...grid.children].forEach(k => { k.style.order = '' })
    })
  }
}
