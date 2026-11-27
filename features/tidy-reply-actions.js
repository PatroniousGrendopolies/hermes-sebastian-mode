/**
 * Tidy Reply Actions — hides buttons the author never uses from the hover row under
 * each bot reply: "Branch in new chat", "Copy" and "Copy full response".
 * Read aloud and Refresh stay. Purely cosmetic; ⌘C on selected text still copies.
 */
const STYLE_ID = 'hermes-tidy-reply-actions-style'
const ROW = "[data-slot='aui_msg-actions']"
const HIDE = ['Branch in new chat', 'Copy', 'Copied', 'Copy full response']
const CSS = HIDE.map(l => `${ROW} button[aria-label='${l}']`).join(',\n') + ' { display: none !important; }\n'

export default {
  id: 'tidy-reply-actions',
  name: 'Tidy Reply Actions',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())
  }
}
