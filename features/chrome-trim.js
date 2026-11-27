/**
 * Chrome Trim — hides Desktop chrome the author doesn't use. Cosmetic only (CSS).
 *  1. Conversation timeline: the thin right-edge strip of tick marks (one per turn).
 *     It's an absolute overlay, so no layout space is reserved. Official toggle:
 *     Settings → Appearance → "Hide thread timeline".
 *  2. Titlebar "Open settings" (gear) and "Layout editor" buttons. Settings stays on
 *     ⌘, and the ⌘K command palette.
 *  3. The blue focus ring inside the ⌘F "Find in page" box. The bar's own border and the
 *     blinking cursor already show where you're typing.
 */
const STYLE_ID = 'hermes-chrome-trim-style'
const CSS = `
[data-slot='thread-timeline'],
button[aria-label='Open settings'],
button[aria-label='Layout editor'] { display: none !important; }
[role='search'] input[type='search'],
[role='search'] input[type='search']:focus,
[role='search'] input[type='search']:focus-visible { outline: none !important; box-shadow: none !important; }
`

export default {
  id: 'chrome-trim',
  name: 'Chrome Trim',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())
  }
}
