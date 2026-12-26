# Connect an agent to OpenDesign

The connector runs on the machine where the daemon runs. Install the OpenDesign desktop app, or run its daemon, on that machine first.

## Choose the route

| Install | Route |
|---|---|
| Desktop app | Open **Settings → MCP server** and copy the snippet for your agent. It uses absolute paths |
| CLI on `PATH` | `od mcp install <agent>` |

**macOS warning.** `/usr/bin/od` is a system octal-dump utility that can shadow the OpenDesign `od`. Desktop installs should use the Settings → MCP server snippet.

## Per agent

| Agent | Command | Configuration |
|---|---|---|
| Claude Code | `od mcp install claude` | Registered through `claude mcp add` (user scope) |
| Cursor | `od mcp install cursor` | `~/.cursor/mcp.json` |
| Antigravity | `od mcp install antigravity` | `~/.gemini/antigravity/mcp_config.json` |
| Codex CLI | `od mcp install codex` | Registered through `codex mcp add` |
| Generic stdio client | None | Copy `command`, `args` and `env` by hand from Settings → MCP server |

Add `--print` for a dry run.

Generic stdio entry. Replace every placeholder with the value from the app:

```json
{
  "mcpServers": {
    "open-design": {
      "command": "<absolute path from the app>",
      "args": ["<absolute path from the app>", "mcp"],
      "env": { "OD_DATA_DIR": "<absolute path from the app>" }
    }
  }
}
```

The `args` in the app's snippet can include a daemon URL. Copy them as shown.

## Environment variables

| Variable | Purpose |
|---|---|
| `OD_DATA_DIR` | Points `od mcp` at the daemon's data folder. Without it, `od mcp` can fall back to `<cwd>/.od`, which is read-only in the packaged app, and fail with `EPERM` |
| `ELECTRON_RUN_AS_NODE=1` | Present when the desktop app's Electron binary serves as Node. Keep it |

## Agent slugs

`od mcp install` accepts these 17 slugs:

`claude`, `codex`, `reasonix`, `raven`, `cursor`, `copilot`, `openclaw`, `antigravity`, `pi`, `vibe`, `hermes`, `cline`, `kimi`, `kiro`, `trae`, `opencode`, `claude-desktop`

For some agents the command only prints a snippet to paste by hand. Follow what it prints.

## Check the connection

1. Restart the agent.
2. Call `list_projects`.
3. Read a `DESIGN.md` resource: `od://design-systems/<id>/DESIGN.md`.
