/**
 * Warm theme: a cream, rust, brown and mustard palette for the whole Desktop app.
 *  - Registers a theme "Warm" (cream #eceae6, ink #161616, 70s rust / brown / mustard,
 *    Helvetica) that shows up in Settings > Appearance like any other theme.
 *  - On first load it remembers the theme you were on, then switches to Warm.
 *  - (The old splash screen code is kept but disabled; see REVERT MODE below.)
 *
 * REVERSIBLE:
 *  - Cmd+K "Warm theme: off" goes back to the theme you had before (and stops the splash).
 *  - Cmd+K "Warm theme: on" turns it back on.
 *  - Or pick any theme in Settings > Appearance, or delete this folder.
 */
import { requestTheme } from '@hermes/plugin-sdk'

const THEME = 'warm'
const SPLASH_ID = 'warm-splash'
const STRIPE_ID = 'warm-stripe'

const BROWN = '#8a3417'
const RUST = '#c04a12'
const ORANGE = '#d96e2b'
const MUSTARD = '#df9a3e'
const CREAM = '#eceae6'
const INK = '#161616'
const HELV = "'Helvetica Neue', Helvetica, Arial, sans-serif"

const colors = {
  background: CREAM,
  foreground: INK,
  card: '#f3f1ec',
  cardForeground: INK,
  muted: '#e2dfd9',
  mutedForeground: '#6f6c66',
  popover: '#f3f1ec',
  popoverForeground: INK,
  primary: RUST,
  primaryForeground: CREAM,
  secondary: '#e6d3b0',
  secondaryForeground: INK,
  accent: '#ecd9b4',
  accentForeground: INK,
  border: '#cdcac4',
  input: '#cdcac4',
  ring: RUST,
  midground: RUST,
  composerRing: '#b9a98c',
  destructive: '#a32d1c',
  destructiveForeground: CREAM,
  sidebarBackground: '#e5e0d6',
  sidebarBorder: '#cdcac4',
  userBubble: '#f1dfbd',
  userBubbleBorder: '#e3c48c'
}

const theme = {
  name: THEME,
  label: 'Warm',
  description: 'Cream, rust, brown and mustard',
  colors,
  darkColors: colors, // the brand is a light look; dark mode keeps it
  typography: { fontSans: HELV }
}

// A thin 70s stripe across the very top of the window while the look is on.
const STRIPE_CSS = `
html[data-hermes-theme='${THEME}'] body::before {
  content: ''; position: fixed; left: 0; right: 0; top: 0; height: 4px; z-index: 2147483000; pointer-events: none;
  background: linear-gradient(to bottom, ${BROWN} 0 33%, ${ORANGE} 33% 66%, ${MUSTARD} 66% 100%);
}`

function showSplash(ctx) {
  document.getElementById(SPLASH_ID)?.remove()
  const el = document.createElement('div')
  el.id = SPLASH_ID
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed; inset:0; z-index:2147483600; background:${CREAM}; color:${INK};
    display:flex; flex-direction:column; justify-content:center; padding:0 7vw; font-family:${HELV};
    text-transform:uppercase; transition:opacity .6s ease; pointer-events:none;`
  el.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:5vh; width:min(560px, 50vw);">
      <div style="height:14px; background:${BROWN}"></div>
      <div style="height:14px; background:${ORANGE}"></div>
      <div style="height:14px; background:${MUSTARD}"></div>
    </div>
    <div style="font-weight:700; font-size:clamp(64px, 13vw, 220px); line-height:.9; letter-spacing:-0.03em;">Hermes</div>
    <div style="font-weight:700; font-size:clamp(20px, 3.2vw, 52px); letter-spacing:.18em; color:${RUST}; margin-top:2.4vh;">Desktop</div>`
  document.body.appendChild(el)
  ctx.setTimeout(() => { el.style.opacity = '0' }, 1800)
  ctx.setTimeout(() => el.remove(), 2500)
  ctx.onDispose(() => el.remove())
}

export default {
  id: 'warm-theme',
  name: 'Warm theme',
  register(ctx) {
    ctx.register({ id: 'theme', area: 'themes', data: theme })

    const store = ctx.storage
    const enabled = store.get('enabled', true)
    const current = () => document.documentElement.dataset.hermesTheme || ''

    const turnOn = () => {
      const now = current()
      if (now && now !== THEME) store.set('previous', now)
      store.set('enabled', true)
      requestTheme(THEME)
    }
    const turnOff = () => {
      store.set('enabled', false)
      const prev = store.get('previous', '')
      if (prev && prev !== THEME) requestTheme(prev)
    }

    ctx.register({
      id: 'off', area: 'palette',
      data: { id: 'warm-theme.off', label: 'Warm theme: off (back to my previous theme)', keywords: ['theme', 'warm', 'revert'], run: turnOff }
    })
    ctx.register({
      id: 'on', area: 'palette',
      data: { id: 'warm-theme.on', label: 'Warm theme: on', keywords: ['theme', 'warm'], run: turnOn }
    })

    document.getElementById(STRIPE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STRIPE_ID
    style.textContent = STRIPE_CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())

    // REVERT MODE (deliberately on): no splash, no stripe; go back to the remembered theme.
    style.remove()
    store.set('enabled', false)
    const prev = store.get('previous', '')
    if (current() === THEME && prev && prev !== THEME) ctx.setTimeout(() => requestTheme(prev), 300)
  }
}
