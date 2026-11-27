/**
 * Quiet Message Time — removes the ↺ "Restore checkpoint" button from user
 * bubbles and the dark hover tooltip on message times. The time itself (e.g.
 * "5:07 PM") stays as a soft label in the bubble's bottom-right corner, shown
 * on hover only. Assistant replies get the same time, muted foreground colour.
 * Other tooltips are untouched: only <time> triggers inside messages are muted.
 */
const STYLE_ID = 'hermes-quiet-message-time-style'
const USER = "[data-slot='aui_user-message-root']"
const ASSIST = "[data-slot='aui_msg-actions']"

const STYLE_TEXT = `
/* No revert button (and its tooltip, which is a child of the same trigger). */
${USER} button[aria-label='Restore checkpoint'] { display: none !important; }
/* Corner cluster: no patch over the bubble, soft white time. */
${USER} [class*='group-hover/user-message:opacity-100'] {
  background: transparent !important;
  padding-left: 0 !important;
}
${USER} time {
  color: rgba(255, 255, 255, 0.7) !important;
  font-size: 11px !important;
  line-height: 16px !important;
  padding: 0 !important;
  margin: 0 !important;
  cursor: default;
  user-select: none;
}
/* Assistant: same idea, muted foreground. */
${ASSIST} time {
  color: var(--muted-foreground, rgba(128,128,128,.8)) !important;
  font-size: 11px !important;
  opacity: .8;
}
`

// Radix opens its tooltip from React pointer/mouse/focus handlers on the
// trigger. Swallow those events in the capture phase, before React sees them,
// for message-time elements only.
const EVENTS = ['pointerover', 'pointerenter', 'pointermove', 'mouseover', 'mouseenter', 'mousemove', 'focusin', 'focus']
const isTime = t => t instanceof Element && t.closest(`${USER} time, ${ASSIST} time`)

export default {
  id: 'quiet-message-time',
  name: 'Quiet Message Time',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = STYLE_TEXT
    document.head.appendChild(style)

    const block = e => {
      if (isTime(e.target)) e.stopImmediatePropagation()
    }
    EVENTS.forEach(n => document.addEventListener(n, block, true))

    // Belt and braces: if a tip somehow opened, close it with Escape-less CSS.
    const dispose = () => {
      style.remove()
      EVENTS.forEach(n => document.removeEventListener(n, block, true))
    }
    ctx.onDispose(dispose)
  }
}
