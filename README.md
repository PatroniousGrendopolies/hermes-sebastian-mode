# Hermes Sebastian Mode

An opinionated, minimalist take on the Hermes Desktop UX, now rebuilt for **Hermes Desktop v1**.

Hermes is the best agent out there. The only problem: the desktop app contains everything. I don't know about you, but I get cognitive overload from too many buttons, sidebars, hover popups and other visual clutter.

Sebastian Mode is my take on Hermes. It ruthlessly pares away everything you don't need every day. It hides tool calls, so all you see is that the bot is working. ⌘↑ and ⌘↓ move between bots, which is the best way to use Hermes.

Make a new bot for every workflow in your life. Skip the cute names and name each one after its workflow. Then make a chief of staff they all report to, so you're not talking to too many bots at once.

Install steps are below. I'd love your feedback.

Much love to the Nous Research team. Thank you for creating an amazing agent.

---

## What's new in 2.0: Sebastian Mode for the new Hermes Desktop

Hermes Desktop v1 is a full redesign (new sidebar, new composer, new status tray), so most of the 1.x tweaks no longer had anything to hook into. 2.0 brings Sebastian Mode to the new app:

- **A sidebar of bots, nothing else.** Only bot cards, newest activity on top. No chat threads under each bot, no "Chats" header, no "New chat" row, no "Agents" header or count, no "Hidden agents" shelf, no filter or mark-all-read buttons, no "Connected" labels.
- **Each card shows the bot's latest message**, not its description. While a bot works or needs you, the card says so instead.
- **Marbles that mean something.** A bot's marble breathes with a halo when it needs you or has an unread reply, and turns slowly with a soft glow while it works. "Working" and "Needs you" are written out too, so you never have to rely on colour alone.
- **One clear "open" outline** on the bot you're in. It moves the moment you click or press ⌘↑ / ⌘↓.
- **⌘↑ / ⌘↓ step through bots** in the order you see them, even from the chat box, without the list jumping around.
- **Search hides until you want it:** scroll up at the top of the list and a round, empty search pill slides in; scroll down and it slides away.
- **A fixed sidebar width** that doesn't shrink or stretch when a bot has a browser tab open. Drag its edge to change it, and it remembers.
- **No icon rail.** The far-left strip of app icons is gone; everything it opened is still in ⌘K and ⌘, (settings).
- **A calmer chat:**
  - tool calls fold into one "working" line, led by the bot's own marble swirling like a lava lamp, with a short plain-English note on what the bot is working toward;
  - background tasks are described in plain English ("Serving files to the TV") instead of raw shell commands (hover for the command);
  - short messages are typed right next to the **+** and only move to their own row when they get long;
  - smaller send / stop buttons, no gradient line under the composer, a centred pill with the bot's name at the top;
  - your messages are blue bubbles on the right (screenshots too), and they widen in narrow split panes instead of wrapping word by word;
  - no "<bot> has new activity" pop-ups.

The 1.x features that still apply (blue bubbles, bot name pill, hide tool calls, quiet message times, quiet preview browsing, speaker button, suggested prompts, tidy reply actions, one rounded menu style, gateway order, warm theme) carry over. `sidebar-tidy` (the 1.x sidebar) is retired: `agents-recent` and `sidebar-v1` replace it.

## Compatibility

- **2.0 (this branch): Hermes Desktop v1.0.x.**
- On Hermes Desktop v0.23.x, use the 1.x release instead: tag [`v1.0.0`](https://github.com/PatroniousGrendopolies/hermes-sebastian-mode/tree/v1.0.0).

Some features rely on the app's internal markup, so a Hermes update can break one of them. If that happens, switch that feature off (see below) and open an issue.

## Install

The ready-to-use plugin is a single file: `dist/sebastian-mode/plugin.js`. No manifest needed.

```sh
mkdir -p ~/.hermes/desktop-plugins/sebastian-mode
curl -L -o ~/.hermes/desktop-plugins/sebastian-mode/plugin.js \
  https://raw.githubusercontent.com/PatroniousGrendopolies/hermes-sebastian-mode/main/dist/sebastian-mode/plugin.js
```

Then reload Hermes Desktop with **⇧⌘R** (or quit with ⌘Q and reopen).

**Upgrading from 1.x?** Delete the old folder first so the two versions don't both run:

```sh
rm -rf ~/.hermes/desktop-plugins/hermes-desktop-mods
```

To uninstall, delete `~/.hermes/desktop-plugins/sebastian-mode` and reload.

## Turning features off and on

- **Everything at once:** ⌥⌘S, or ⌘K → "Sebastian Mode: switch everything on/off". Handy for before/after demos. Not remembered, so a reload always comes back on.
- **One feature:** ⌘K → "Sebastian Mode: switch <feature> on/off". Takes effect immediately and is remembered across restarts.

## The features

| Feature | What it does |
|---|---|
| `agents-recent` | Bots-only sidebar sorted by latest activity, latest message under each name, pulsing / turning marbles, Working and Needs-you colours with written labels, the "open" outline, even card spacing. |
| `sidebar-v1` | Strips the v1 sidebar and composer chrome listed above, scroll-up search, fixed sidebar width, inline typing beside the +, no activity pop-ups, the bot-card menu trimmed to "Edit…". |
| `hide-rail` | Hides the far-left icon rail. |
| `bot-status-cards` | ⌘↑ / ⌘↓ bot stepping (plus the 1.x status cards on older layouts). |
| `hide-tool-calls` | Folds tool calls and thinking into one working line with the bot's marble and a goal-focused summary. |
| `task-line` | Plain-English descriptions for background tasks in the status tray. |
| `blue-bubbles` | iMessage-style blue bubbles for your own messages. |
| `bot-name-pill` | A clean, centred bot-name pill at the top of each chat. |
| `chrome-trim` | Hides small bits of chrome (like the timeline strip on the right). |
| `edge-peek-delay` | The sidebar no longer slides out the instant your mouse touches the left edge of a narrow window. |
| `quiet-message-time` | No restore-checkpoint button on your messages, no dark tooltip on times. |
| `quiet-preview-browsing` | No loud "watch" overlay when a bot drives a web page in the preview pane. |
| `speaker-voice-button` | A speaker icon instead of a sound wave on read-aloud buttons. |
| `suggested-prompts` | Suggestion pills above the composer for chosen bots (configurable). |
| `tidy-reply-actions` | Hides Branch and Copy in the hover row under replies. |
| `ui-standard` | One rounded, sentence-case look for menus, popovers, dialogs and the command palette. |
| `gateway-order` | Lift one gateway section above another (configurable). |
| `warm-theme` | Registers a cream, rust, brown and mustard theme "Warm" in Settings > Appearance. Off unless you pick it. |

The plain-English summaries (`hide-tool-calls`, `task-line`, and the 1.x status cards) use your own Hermes gateway's model through the plugin API. Obvious secrets (API keys, bot tokens) are stripped before anything is sent, and results are cached.

## Configuring

- **gateway-order**: edit the `CONFIG` object at the top of `features/gateway-order.js`. `first` is a regex for the gateway section label to lift, `before` is the one it goes above. The defaults are placeholders ("My Bot" above "Local").
- **suggested-prompts**: edit the `PROMPTS` object at the top of `features/suggested-prompts.js`. Keys are bot display names, with an optional gateway match and your own pills. The "Example Bot" entry is only a sample.

After editing, rebuild (below) and copy the new `plugin.js` over the installed one.

## Building and testing

Each feature is a standalone file in `features/`, listed in `features.json` in load order. `host.js` is the wrapper that gives every feature its own context, isolates failures and handles the on/off switches.

```sh
python3 build.py          # writes dist/sebastian-mode/plugin.js
npm i playwright          # once, for the tests (or set PLAYWRIGHT_PATH to an existing install)
node test/smoke.cjs       # prints PASS
node test/test-gateway-order.cjs
```

## License

MIT, see `LICENSE`.
