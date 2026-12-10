/**
 * Hide Rail (Hermes v1): "this entire sidebar is useless, get rid of it" = the far-left
 * icon rail ([data-slot='global-nav']: logo, Chat/Agents/Skills/Plugins/Docs/Jobs, bell, gear).
 * The chats sidebar slides to the window edge; its top band makes room for the macOS traffic
 * lights. Everything the rail opened is still reachable: Cmd+K (command palette), Cmd+, (settings).
 * Cmd+K "Sebastian Mode: switch hide rail off" brings it back.
 */
const CSS = `
:root[data-shell='portal'] [data-slot='global-nav'] { display: none !important; }
:root[data-shell='portal'] { --global-nav-width: 0px !important; --portal-rail-reserve: 0px !important; }
/* Room for the traffic lights, which used to sit over the rail. */
:root[data-shell='portal'] .portal-sidebar-head {
  padding-inline-start: max(78px, var(--window-native-start, 0px)) !important;
  min-block-size: max(38px, var(--window-native-top, 0px)) !important;
}
`

export default {
  id: 'hide-rail',
  name: 'Hide Rail',
  register(ctx) {
    const style = document.createElement('style')
    style.dataset.hideRail = ''
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())
  }
}
