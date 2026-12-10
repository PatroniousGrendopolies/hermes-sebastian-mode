/**
 * UI Standard — one rounded, sentence-case look for Desktop chrome. CSS only.
 *  1. Menus / popovers / selects / context menus / command palette / tooltips / dialogs get the
 *     rounded radii the rest of the user's plugins use (container 14px, rows 10px as inset pills,
 *     inset separators, dialogs 18px, keycaps 6px). Desktop's own radius scalar is 0.2 (near-square),
 *     so these are fixed px with !important, and scoped --radius-* vars so nested rounded-* follow.
 *  2. The ALL-CAPS / tracking-wide / monospace label style is removed everywhere EXCEPT real code
 *     (pre, code, kbd text, tool-call details, diffs, terminal, editors). Hierarchy is kept with
 *     weight + muted colour. No colour-only signals are touched.
 * Targets data-slot / role attributes and Tailwind's literal `.uppercase` utility, not brittle classes.
 */
const STYLE_ID = 'hermes-ui-standard-style'

const MENU = [
  "[data-slot='dropdown-menu-content']", "[data-slot='dropdown-menu-sub-content']",
  "[data-slot='context-menu-content']", "[data-slot='context-menu-sub-content']",
  "[data-slot='select-content']", "[data-slot='popover-content']",
  "[role='menu']", "[data-slot='fan-menu']", '.st-menu'
]
const MENU_ROWS = [
  "[data-slot='dropdown-menu-item']", "[data-slot='dropdown-menu-checkbox-item']", "[data-slot='dropdown-menu-radio-item']",
  "[data-slot='dropdown-menu-sub-trigger']", "[data-slot='context-menu-item']", "[data-slot='context-menu-checkbox-item']",
  "[data-slot='context-menu-sub-trigger']", "[data-slot='select-item']", "[data-slot='command-item']",
  "[role='menuitem']", "[role='menuitemcheckbox']", "[role='menuitemradio']", '.st-item'
]
const SEPS = ["[data-slot='dropdown-menu-separator']", "[data-slot='context-menu-separator']", "[data-slot='select-separator']", "[data-slot='command-separator']"]
const LABELS = ["[data-slot='dropdown-menu-label']", "[data-slot='context-menu-label']", "[data-slot='select-label']", "[cmdk-group-heading]", "[data-slot='command-group'] [cmdk-group-heading]"]
const DIALOGS = ["[data-slot='dialog-content']", "[data-slot='sheet-content']", "[role='dialog']", "[role='alertdialog']"]
const J = a => a.join(',\n')
const under = (parents, tail) => J(parents.map(p => `${p} ${tail}`))

const CSS = `
/* Composer dock cards (Queued, status stack): Desktop attaches them to the chat bar with
   only the top corners rounded (rounded-t-2xl at a tiny radius scale = square). Make them
   their own fully rounded box with a small gap above the chat bar. */
[class*='rounded-t-2xl'][class*='border-b-0'] {
  border-radius: 16px !important; border-bottom-width: 1px !important; border-bottom-style: solid !important;
  margin-bottom: 6px !important; overflow: hidden;
}
[class*='rounded-b-2xl'][class*='border-t-0'] {
  border-radius: 16px !important; border-top-width: 1px !important; border-top-style: solid !important;
  margin-top: 6px !important; overflow: hidden;
}
.rounded-2xl { border-radius: 18px !important; }
.rounded-t-2xl { border-top-left-radius: 18px !important; border-top-right-radius: 18px !important; }
.rounded-b-2xl { border-bottom-left-radius: 18px !important; border-bottom-right-radius: 18px !important; }

/* Round corners everywhere: Desktop's radius scale is tiny (0.2), so lift the
   shared radius tokens and the literal rounded-* utilities app-wide. */
:root:root { --radius-sm: 8px; --radius-md: 10px; --radius-lg: 14px; --radius-xl: 18px; }
.rounded-sm { border-radius: 6px !important; }
.rounded, .rounded-md { border-radius: 10px !important; }
.rounded-lg { border-radius: 14px !important; }
.rounded-xl { border-radius: 18px !important; }

/* No frame around system rows (self-improvement review, 'Will resume...' status): plain lines only. */
[data-slot='aui_system-message-root'], [data-slot='aui_system-message-root'] *,
[data-slot='aui_background-resume'], [data-slot='aui_background-result'] {
  border: 0 !important; outline: none !important; box-shadow: none !important; background: transparent !important;
}

/* ---------- 1. Rounded containers ---------- */
${J(MENU)} {
  border-radius: 14px !important;
  --radius-sm: 8px; --radius-md: 10px; --radius-lg: 14px; --radius-xl: 18px;
  overflow-x: hidden;
}
${J(["[data-slot='dropdown-menu-content']", "[data-slot='dropdown-menu-sub-content']", "[data-slot='context-menu-content']", "[data-slot='context-menu-sub-content']", "[data-slot='select-content']", '.st-menu'])} {
  padding: 6px !important;
}
[data-slot='command'] { border-radius: 14px; }
[data-slot='command-input-wrapper'] { border-radius: 10px; }
[data-slot='command-input'] { border-radius: 10px; }
${J(DIALOGS)} { --radius-xl: 18px; --radius-lg: 14px; --radius-md: 10px; --radius-sm: 8px; }
[data-slot='dialog-content'], [data-slot='sheet-content'], [role='alertdialog'] { border-radius: 18px !important; }
[data-slot='dialog-content'] > div, [data-slot='dialog-banner'] { border-radius: 18px; }
[data-slot='dialog-banner'] { border-top-left-radius: 0; border-top-right-radius: 0; }
[data-slot='tooltip-content'], .tooltip-bubble, [data-slot='tooltip-content'] > * { border-radius: 10px !important; }
[data-slot='tooltip-arrow'] { display: none !important; }
/* composer attach menu + completion drawer share composerPanelCard */
[data-slot='dropdown-menu-content'].w-60 { border-radius: 14px !important; }

/* ---------- rows: inset rounded pill, not a full-bleed bar ---------- */
${J(MENU_ROWS)} {
  border-radius: 10px !important;
  padding-top: 6px; padding-bottom: 6px;
  padding-left: 10px; padding-right: 10px;
  margin-inline: 0 !important;
}
${J(["[data-slot='dropdown-menu-search']"])} { margin: 0 0 4px; }
${J(SEPS)}, [role='separator'] { margin: 6px 8px !important; }
${J(["[data-slot='dropdown-menu-content'] > div:not([data-slot]):not([role])", "[data-slot='dropdown-menu-content'] > div:last-child:not([data-slot]):not([role])"])} {
  border-radius: 10px; padding: 6px 10px;
}
/* Desktop's base Button/Input use literal near-square radii (rounded-[2.5px], rounded-[4px])
   that the token lift above can't reach: round them too (fields, icon buttons, toolbar glyphs). */
[class*='rounded-[2.5px]'], [class*='rounded-[3px]'], [class*='rounded-[4px]'] { border-radius: 8px !important; }
input[data-slot='input'] { border-radius: 10px !important; }

/* ---------- Built-in browser (preview pane) ---------- */
/* Address bar = a pill like the composer, proportional font. */
div[class*='min-h-(--titlebar-height)']:has(.codicon-refresh) input[data-slot='input'] {
  border-radius: 999px !important; padding-left: 12px !important;
  font-family: var(--dt-font-kbd, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif) !important;
}
div[class*='min-h-(--titlebar-height)']:has(.codicon-refresh) input[data-slot='input'] + button { border-radius: 999px !important; }
/* Browser bar glyph buttons: round hover pills. */
div[class*='min-h-(--titlebar-height)']:has(.codicon-refresh) button[data-slot='button'],
div[class*='min-h-(--titlebar-height)']:has(.codicon-refresh) button { border-radius: 8px !important; }
/* Preview / browser tabs get the same rounded top corners as the main chat tab. */
[data-tree-tab^='preview-tile:']:not([data-vertical]) { border-top-left-radius: 12px !important; border-top-right-radius: 12px !important; overflow: hidden; }
/* 'Can't load page' URL: sans, not monospace. */
[data-slot='empty-state'] a.font-mono, a.font-mono.underline { font-family: var(--dt-font-kbd, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif) !important; }

/* keycaps stay mono-ish/keycap-styled but share the rounded standard */
kbd, [data-slot='kbd'] { border-radius: 6px !important; }

/* ---------- 2. No all-caps / mono / tracking on UI labels ---------- */
/* Tailwind's literal utilities used across Desktop chrome (section headers, badges, tab labels). */
.uppercase, [class*='uppercase'] {
  text-transform: none !important;
  letter-spacing: normal !important;
  font-family: var(--dt-font-kbd, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif) !important;
}
/* Tracking utilities without uppercase (e.g. 'tracking-widest' on shortcuts). */
[class*='tracking-wide'], [class*='tracking-wider'], [class*='tracking-widest'], [class*='tracking-['] { letter-spacing: normal !important; }
/* Sentence case at ~10px is hard to read: lift the tiny label sizes a touch, weight keeps hierarchy. */
.uppercase[class*='text-[0.5'], .uppercase[class*='text-[0.6'] { font-size: 0.72rem !important; }
.uppercase.font-medium { font-weight: 600; }
/* Menus: every label/row, whatever the source class, is sans + sentence case. */
${J(MENU)}, ${J(MENU_ROWS)}, ${J(LABELS)}, ${under(MENU, '*:not(kbd):not(code):not(pre):not(svg):not(svg *)')} {
  text-transform: none !important; letter-spacing: normal !important;
}
${J(MENU)}, ${J(MENU_ROWS)}, ${J(LABELS)}, ${under(MENU, '*:not(kbd):not(code):not(pre):not(.font-mono):not([data-slot=kbd])')} {
  font-family: var(--dt-font-kbd, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif) !important;
}
${J(LABELS)} {
  font-size: 0.75rem !important; font-weight: 600 !important; padding: 4px 10px 2px !important;
  color: var(--ui-text-tertiary, inherit);
}
${J(["[data-slot='dropdown-menu-shortcut']", "[data-slot='command-shortcut']"])} { letter-spacing: normal !important; }
/* sidebar-tidy 'Bots ▾' button */
.st-btn { letter-spacing: normal !important; text-transform: none !important; }
/* Real code stays monospace (re-assert in case a label rule above is broader than expected). */
pre, code, pre *, code *, [data-slot='tool-call'] pre, .aui-md pre, .aui-md code, .cm-editor, .cm-editor *, .aui-error-details-raw, textarea.font-mono, input.font-mono {
  font-family: var(--font-mono, var(--dt-font-mono, ui-monospace, Menlo, monospace)) !important;
  text-transform: none;
}
`

export default {
  id: 'ui-standard',
  name: 'UI Standard',
  register(ctx) {
    document.getElementById(STYLE_ID)?.remove()
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())
  }
}
