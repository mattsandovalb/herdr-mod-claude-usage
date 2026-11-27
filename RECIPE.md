# Claude usage

A small sidebar panel that shows how much of your Claude plan you have used:
the 5-hour session limit and the weekly limit, each as a percentage, a bar,
and a countdown to when it resets. It reads the same numbers Claude Code's
`/usage` shows, using the login Claude Code already has on this machine.

![Claude usage](preview.png)

## What you see

A block about 150px tall, meant to sit at the bottom of the sidebar (above
the footer), on the theme's `chrome` background, padded 12px left/right and
10px top/bottom, rows 8px apart:

1. **Header row:** "Claude usage" (12px, semibold, `foreground`) on the left;
   a refresh glyph `↻` (11px, `muted`) on the right.
2. **Error line (only when there is one):** `⚠ <error>` in 10px `blocked`
   color, e.g. `⚠ HTTP 401` or `⚠ no Claude Code login`.
3. **Session row:** label "Session" (11px semibold, `foreground`) left and the
   percentage right (11px semibold, level color); under it a 6px-tall bar,
   radius 3, track `raised`, fill in the level color at that width; under the
   bar, 10px `dim` text "Session resets in 4h 56m - 23:00".
4. **Weekly row:** same shape, label "Weekly", reset text with the weekday:
   "Weekly resets in 6d 7h - Fri 02:00".

Level color: under 60% the theme's `done` color, 60–84% `working`, 85%+
`blocked`. Before the first answer a row shows its label in `muted` and `—`
in `dim`.

## How it behaves

- Fetches on open, then every 120 s. While fetching, the refresh glyph turns
  into `···` in `accent`; clicking `↻` fetches right away (hover: `hover` bg).
- The countdown text re-renders every 30 s without refetching.
- Countdown format: `Xd Yh` over a day, `Xh Ym` over an hour, else `Xm`,
  `now` once past. Clock time is local `HH:MM`.
- On a failed fetch it keeps the last good numbers and shows the error line
  above them; the next good fetch clears it.
- It does not react to agent status; it is account-wide, not per pane.

## Built from

- One mod, `mods/claude-usage/`: `mod.json` `{ "place": "none", "size": 200 }`,
  `main.js` (a `View` from `gpui-kit`, `v_flex`/`h_flex` from `gpui-base`,
  `theme`, `exec`, `appHome` from `herdr`), and `probe.py`.
- `main.js` runs `exec("python3", ["-I", appHome()+"/mods/claude-usage/probe.py", "usage"], {timeout: 20000})`
  inside `cx.spawn`, parses the JSON on stdout, and uses `cx.timer.every` for
  the 120 s poll and the 30 s redraw.
- `probe.py` (stdlib only) reads `claudeAiOauth.accessToken` from
  `~/.claude/.credentials.json` and calls
  `GET https://api.anthropic.com/api/oauth/usage` with headers
  `Authorization: Bearer <token>` and `anthropic-beta: oauth-2025-04-20`.
  It prints `{"usage": {"five_hour": {"pct", "resets_at"}, "seven_day": {...}}}`
  (from the response's `utilization` / `resets_at`) or `{"usage": {"error": ...}}`.
- Placed by a layout block in the sidebar column, above `sidebar-footer`:
  `{"id": "claude-usage", "type": "block", "content": {"mod": "claude-usage"}, "size": {"px": 150}, "min": 60, "max": 600}`.

## Watch out

- **Reaches the network, runs a program and reads a file outside its folder:**
  it runs `python3`, reads Claude Code's OAuth token from
  `~/.claude/.credentials.json`, and sends it only to `api.anthropic.com`.
  The token is never printed, logged or written.
- Needs Claude Code logged in with a Claude subscription (Pro/Max) on this
  machine, and `python3` on `PATH`. API-key logins have no plan usage.
- Claude Code refreshes the token; the mod only reads it. Right after it
  expires you may see `⚠ HTTP 401` until Claude Code refreshes it and the next
  poll (or a click on `↻`) runs.
- macOS: Claude Code keeps the login in the Keychain, not in
  `~/.claude/.credentials.json`, so this build shows `⚠ no Claude Code login`
  there. A macOS build would read it with
  `security find-generic-password -s "Claude Code-credentials" -w`.
- The usage endpoint is the one Claude Code uses itself; it is not a
  documented public API and may change.
- Create `mod.json` before `main.js`, or Herdr may dock a stray copy at the
  layout root when it first sees the folder.

## Done when

- `herdr-app check mods/claude-usage` passes.
- `python3 -I mods/claude-usage/probe.py` prints a `five_hour` and a
  `seven_day` object with `pct` and `resets_at`.
- The panel shows Session and Weekly percentages that match Claude Code's
  `/usage`, with reset countdowns, and the bar color changes at 60% and 85%.
- Clicking `↻` shows `···` and then fresh numbers.
- Renaming `~/.claude/.credentials.json` makes it show `⚠ no Claude Code login`.
