/**
 * Quiet Preview Browsing: when a bot drives a web page in the preview pane
 * (drive_preview), Desktop paints its "watch" overlay on the page: pink boxes
 * around every clickable element with ref labels (BTN-HELP...), a fake cursor,
 * scan lines. Useful for debugging, unnerving for people. This plugin hides
 * that overlay inside every preview <webview>. The bot still sees and clicks
 * exactly the same; only the drawing is hidden.
 * Deliberate marks from annotate_preview (<hermes-annotate>) are kept.
 * Disable: rename to plugin.js.disabled.
 */
const CSS = 'hermes-watch{display:none!important;visibility:hidden!important;opacity:0!important}'

export default {
  id: 'quiet-preview-browsing',
  name: 'Quiet Preview Browsing',
  register(ctx) {
    const seen = new WeakSet()
    const quiet = wv => {
      try {
        if (typeof wv.insertCSS === 'function') wv.insertCSS(CSS).catch(() => {})
      } catch {}
    }
    const hook = wv => {
      if (seen.has(wv)) return
      seen.add(wv)
      // insertCSS lasts for the current document only: redo it on every load.
      for (const ev of ['dom-ready', 'did-navigate', 'did-navigate-in-page', 'did-frame-finish-load']) {
        wv.addEventListener(ev, () => quiet(wv))
      }
      quiet(wv)
    }
    const scan = () => document.querySelectorAll('webview').forEach(hook)
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    // Belt and braces: the overlay is re-created on each bot action.
    const iv = setInterval(() => document.querySelectorAll('webview').forEach(quiet), 4000)
    const dispose = () => {
      mo.disconnect()
      clearInterval(iv)
    }
    ctx?.onDispose?.(dispose)
    return dispose
  }
}
