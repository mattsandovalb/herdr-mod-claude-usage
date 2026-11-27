# herdr-mod-claude-usage

A [Herdr](https://herdr.dev) mod: Claude plan usage (5-hour session + weekly) in the sidebar.

![Claude usage](preview.png)

Install: ask your agent in Herdr to add `herdr.dev/mods/mattsandovalb/claude-usage`,
or copy `mods/claude-usage/` to `~/.config/herdr-app/mods/` and add a block
`{"mod": "claude-usage"}` to your layout's sidebar. See [RECIPE.md](RECIPE.md).

Requires Claude Code logged in (Linux: `~/.claude/.credentials.json`) and `python3`.
The mod sends your Claude Code token only to `api.anthropic.com`.
