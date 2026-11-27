/**
 * Speaker Voice Button — swaps Desktop's sound-wave icon (Tabler "wave-sine",
 * imported as AudioLines) for a speaker everywhere it appears: the "Read aloud"
 * button under every reply, the composer's "Start voice conversation" button
 * and the voice menus. Purely cosmetic: same buttons, actions and tooltips.
 */
const STYLE_ID = 'hermes-speaker-voice-button-style'

// Lucide "volume-2", drawn as a mask so it takes the button's own text colour.
const SPEAKER = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>' +
  '<path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/></svg>'
)

const ICON = 'svg.tabler-icon-wave-sine'
const CSS = `
${ICON} > * { display: none !important; }
${ICON} {
  background-color: currentColor;
  -webkit-mask: url("data:image/svg+xml,${SPEAKER}") center / contain no-repeat;
          mask: url("data:image/svg+xml,${SPEAKER}") center / contain no-repeat;
}
`

export default {
  id: 'speaker-voice-button',
  name: 'Speaker Voice Button',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())
  }
}
