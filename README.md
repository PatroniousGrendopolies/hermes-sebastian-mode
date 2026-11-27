# Hermes Sebastian Mode

An opinionated, minimalist take on the Hermes Desktop UX.

Hermes is the best agent out there. The only problem: the desktop app contains everything. I don't know about you, but I get cognitive overload from too many buttons, sidebars, hover popups and other visual clutter.

Sebastian Mode is my take on Hermes. It ruthlessly pares away everything you don't need every day. It hides tool calls, so all you see is that the bot is working. ⌘↑ and ⌘↓ move between bots, which is the best way to use Hermes.

The Sessions view is tucked away and best left ignored. Make a new bot for every workflow in your life. Skip the cute names and name each one after its workflow. Then make a chief of staff they all report to, so you're not talking to too many bots at once.

Install steps are below. I'd love your feedback.

Much love to the Nous Research team. Thank you for creating an amazing agent.

---

A bundle of 15 small tweaks for [Hermes Desktop](https://hermes-agent.nousresearch.com/docs). They are shipped as one runtime plugin, and every feature can be switched on or off on its own.

Built and tested against Hermes Desktop v0.23.x. Other versions may work, but some features rely on the app's internal markup, so a UI update can break one of them. If that happens, switch that feature off (see below).

## What is in it

- **blue-bubbles**: your own messages get an iMessage-style blue, rounded bubble.
- **bot-name-pill**: chat panes get a clean header with the bot's name in a pill instead of the tab strip.
- **bot-status-cards**: each bot in the roster becomes a color-blind-friendly status card with a short summary of what it did and what you need to do.
- **chrome-trim**: hides some Desktop chrome (like the thin timeline strip on the right edge).
- **edge-peek-delay**: the sidebar no longer slides out the instant your mouse touches the left edge of a narrow window.
- **gateway-order**: lift one gateway section above another in the Bots list (configurable, see below).
- **hide-tool-calls**: folds away tool calls and "thinking" in each turn, so chats read like plain conversation.
- **quiet-message-time**: removes the restore-checkpoint button on your messages and the dark hover tooltip on times.
- **quiet-preview-browsing**: turns off the loud "watch" overlay when a bot drives a web page in the preview pane.
- **sidebar-tidy**: the sidebar opens on Bots, with a small dropdown header and a search box that stays hidden until you pull down.
- **speaker-voice-button**: swaps the sound-wave icon for a speaker on read-aloud and voice buttons.
- **suggested-prompts**: a row of suggestion pills above the composer for chosen bots (configurable, see below).
- **tidy-reply-actions**: hides the Branch and Copy buttons in the hover row under replies.
- **ui-standard**: one rounded, sentence-case look for menus, popovers, dialogs and the command palette.
- **warm-theme**: registers a cream, rust, brown and mustard theme "Warm" in Settings > Appearance. Plain theme registration only, it does not force itself on.

## Install

The ready-to-use plugin is in `dist/hermes-desktop-mods/`. It is a single file, `plugin.js`, with no manifest needed.

1. Download `dist/hermes-desktop-mods/plugin.js` from this repo.
2. Put it at `~/.hermes/desktop-plugins/hermes-desktop-mods/plugin.js` (create the folder first):

   ```sh
   mkdir -p ~/.hermes/desktop-plugins/hermes-desktop-mods
   curl -L -o ~/.hermes/desktop-plugins/hermes-desktop-mods/plugin.js \
     https://raw.githubusercontent.com/PatroniousGrendopolies/hermes-desktop-mods/main/dist/hermes-desktop-mods/plugin.js
   ```

3. Reload or fully restart Hermes Desktop (Cmd+Q, then reopen).

To uninstall, delete that folder and restart.

## Turning features off and on

Open the command palette (Cmd+K) and search for `Mods: switch`. Each feature has an entry like "Mods: switch hide tool calls on/off". Running it flips that feature immediately, no restart needed, and the choice is remembered across restarts.

## Configuring

- **gateway-order**: edit the `CONFIG` object at the top of `features/gateway-order.js`. `first` is a regex for the gateway section label to lift, `before` is the one it goes above. Defaults are generic placeholders ("My Bot" above "Local").
- **suggested-prompts**: edit the `PROMPTS` object at the top of `features/suggested-prompts.js`. Keys are bot display names, with optional gateway match and your own pills. The default "Example Bot" entry is only a sample.

After editing, rebuild (below) and copy the new `plugin.js` over the installed one.

## Building and testing

Each feature is a standalone file in `features/`, listed in `features.json`. `host.js` is the wrapper that gives every feature its own context, isolates failures and handles the on/off toggles.

```sh
python3 build.py          # writes dist/hermes-desktop-mods/plugin.js
npm i playwright          # once, for the tests (or set PLAYWRIGHT_PATH to an existing install)
node test/smoke.cjs       # prints PASS
node test/test-gateway-order.cjs
```

## License

MIT, see `LICENSE`.
