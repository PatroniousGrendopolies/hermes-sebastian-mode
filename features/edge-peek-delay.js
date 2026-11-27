/**
 * Edge Peek Delay — when the window is too narrow to dock the sidebar, Desktop
 * slides it out the instant the mouse touches a 6px strip on the left edge.
 * In half-screen that fires every time the cursor crosses in from the window
 * next door. This plugin swallows that instant hover and only opens the panel
 * when the mouse RESTS on the left edge for DWELL_MS, then shows the Bots tab.
 * ⌘B and the titlebar toggle are untouched. Disable: rename to plugin.js.disabled.
 */
const DWELL_MS = 450
const EDGE_PX = 8
const OPEN_TAB = 'Bots' // tab to show after a deliberate edge peek ('' = leave Desktop's choice)
const STRIP = 'div.absolute.inset-y-0.z-30.left-0[class~="w-1.5"]'

export default {
  id: 'edge-peek-delay',
  name: 'Edge Peek Delay',
  register(ctx) {
    let passing = false
    let timer = null

    // React derives onMouseEnter from mouseover (target = strip) AND from mouseout
    // (relatedTarget = strip): drop both real events so a passing cursor does nothing.
    const isStrip = el => el instanceof Element && el.matches(STRIP)
    const block = e => {
      if (passing) return
      if ((e.type === 'mouseover' && isStrip(e.target)) || (e.type === 'mouseout' && isStrip(e.relatedTarget))) {
        e.stopImmediatePropagation()
      }
    }
    const cancel = () => {
      clearTimeout(timer)
      timer = null
    }
    const pickTab = () => {
      if (!OPEN_TAB) return
      const tab = [...document.querySelectorAll('[data-narrow-overlay-tab]')].find(
        t => t.textContent.trim().toLowerCase() === OPEN_TAB.toLowerCase()
      )
      if (tab && tab.getAttribute('aria-selected') !== 'true') {
        tab.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))
      }
    }
    const open = () => {
      timer = null
      const strip = document.querySelector(STRIP)
      if (!strip || document.querySelector('[data-narrow-overlay]')) return
      passing = true
      try {
        strip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: null }))
      } finally {
        passing = false
      }
      requestAnimationFrame(() => requestAnimationFrame(pickTab))
    }
    const move = e => {
      if (e.clientX <= EDGE_PX && document.querySelector(STRIP)) {
        if (!timer) timer = setTimeout(open, DWELL_MS)
      } else cancel()
    }
    const out = e => {
      if (!e.relatedTarget) cancel() // left the window
    }

    window.addEventListener('mouseover', block, true)
    window.addEventListener('mouseout', block, true)
    window.addEventListener('mousemove', move, true)
    document.addEventListener('mouseout', out, true)

    const dispose = () => {
      cancel()
      window.removeEventListener('mouseover', block, true)
      window.removeEventListener('mouseout', block, true)
      window.removeEventListener('mousemove', move, true)
      document.removeEventListener('mouseout', out, true)
    }
    ctx?.onDispose?.(dispose)
    return dispose
  }
}
