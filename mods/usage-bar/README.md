# usage-bar

A row of pills above the Claude Code prompt showing how much of your plan you've used and how fast. It stretches to the band's width and follows your light or dark theme.

![usage-bar in dark, light and narrow layouts](docs/preview.png)

| Pill | Meaning |
| --- | --- |
| gauge **5h** | 5-hour rate-limit window: bar with % used, then time until it resets |
| calendar **7d** | 7-day window, same layout |
| tick inside a bar | **Pace marker**: how much of the window's time has passed. Fill short of the tick means you're under pace; past it, you're using it faster than it refills |

Rate-limit pills appear only on a Claude subscription (Pro / Max). In a new session they show up after the first reply; until then the band stays empty.

The bars glow softly. On the desktop app, **Pip**, a small creature, roams along the top of the bar and sits down for a rest at each end of its walk. Hover over Pip and it gets irritated, turns red and runs the other way. VS Code draws Pip too, but has no hover. With "reduce motion" on in your system settings, everything stays still.

## Where it works

| Claude Code surface | Supported | How it shows |
| --- | :---: | --- |
| Claude desktop app, Code tab | ✅ | Band above the prompt: SVG pills, colors follow the app's light/dark theme |
| Terminal (CLI), incl. VS Code / JetBrains integrated terminal | ✅ | Band above the prompt: text with Unicode glyphs, colored by your `/theme` |
| VS Code extension panel | ✅ | **Pane**, opened automatically when VS Code joins the session (the extension has no band above the prompt) |
| Claude mobile app (Remote Control) | ⚠️ text | Run `/usage-bar`: shows a text summary (% used, pace, reset time). A phone following a session over Remote Control mirrors the transcript as text and never asks mods to draw |
| Any surface | ✅ | `/usage-bar` prints the summary; surfaces that draw mod UI (desktop, VS Code) replace it with live pills and also open the pane |

The mod runs inside Claude Code on the machine where it's installed. The desktop app and VS Code are *remote surfaces*: they ask that Claude Code what to draw, so there is nothing to install in the extension. Tested 2026-10-03: a phone following a desktop session over Remote Control does not attach as a drawing surface (it only mirrors transcript text), so `/usage-bar` falls back to its text summary there.

## Theme picker

With [theme-studio](../../themes/theme-studio) installed, the band (and the `/usage-bar` pane) gains a second row with two dropdowns: **Theme** picks the look, and the mode dropdown (☀ / ☾ plus the current version's name) picks Auto (switches by local time), Always light or Always dark. They run theme-studio's `/look` command. Without theme-studio the row doesn't appear. Desktop and mobile only; the terminal band is unchanged.

## Install

Requires Claude Code 2.1.286 or newer.

**Desktop app and terminal**: run once in any shell; both read the same `~/.claude` config:

```bash
claude plugin marketplace add ravipatel7/claude-mods
claude plugin install usage-bar@claude-mods
```

Then start a new Code session in the desktop app, or a new `claude` session in the terminal.

Inside a terminal session you can do the same with `/plugin marketplace add ravipatel7/claude-mods` and `/plugin install usage-bar@claude-mods`.

**Try it without installing:**

```bash
claude --plugin-dir /path/to/claude-mods/mods/usage-bar
```

## Update

```bash
claude plugin marketplace update claude-mods
claude plugin update usage-bar@claude-mods
```

## Uninstall

```bash
claude plugin uninstall usage-bar@claude-mods
```

Hide it for a moment without uninstalling: collapse the band with `ctrl+x ctrl+a`.

## How it works

`hooks/register.tsx` hooks these events:

- `session.start` seeds rate limits from `$.session.usage()` and starts a one-minute tick for the reset countdowns.
- `session.measure`: Claude Code pushes fresh rate-limit figures after each turn.
- `ui.render` on `AbovePrompt` draws the row and steps aside while a survey uses the band.
- `ui.render` on the `usage-bar` **Pane** draws the same row; `/usage-bar` (a registered command) opens it and draws the same live row in its own output row (`CommandOutput`, raised on every surface), and `session.start` / `session.attach` open it automatically when a VS Code client is attached.

On the desktop the row is one SVG sized to the band: the usage bars stretch so the two pills fill its width, and on a narrow band the row scales down rather than wrapping. Colors are CSS variables switched by `prefers-color-scheme`. Icons are from [Lucide](https://lucide.dev) (ISC license).

Values live in `$.state` (declared in `types/index.d.ts`) and survive a reload of the mod.

## Configure / develop

Constants at the top of `hooks/register.tsx`:

- `TINTS`: light and dark background/accent pair per pill
- `ICONS`: SVG paths
- `hooks/critter.ts`: Pip's drawing, walking speed and how far it runs
- `H`, `PAD`, `BAR_W`: pill geometry
- `CELL_PX`: px per column the desktop reports (7.8 by default). If the row stops short of, or overshoots, the band's right edge, adjust this.

```bash
claude plugin validate mods/usage-bar
```
