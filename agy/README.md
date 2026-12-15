# DSH Adapter for Antigravity

[简体中文](README.zh-CN.md) | **English**

<p align="center">
  <img src="assets/logo.jpg" alt="DSH Adapter for Antigravity Icon" width="220" />
</p>

Connects **Google Antigravity** directly to a running **DeepSeek Harness Desktop (DSH)** instance so Antigravity can delegate coding, refactoring, and testing tasks to real DSH agent sessions—with live progress tracking, mid-run steering, and same-session continuation.

## Scope (What This Plugin Does and Does Not Do)

### Included (Antigravity Client Side)

- **Thin stdio MCP client (`mcp/server.mjs` + `mcp_config.json`)**: registers MCP server `dsh-adapter_hub` exposing 11 worker dispatch and inspection tools, forwarding requests over loopback HTTP to a running DSH Desktop instance.
- **Delegation rule (`rules/AGENTS.md`)**: defines clear boundaries between tasks delegated to DSH workers (larger code generation, multi-file edits, tests/scripts) and work kept in Antigravity (planning, small surgical edits, final `git diff` review).
- **Subagent dispatchers (`agents/ds-flash.md`, `agents/ds-pro.md`)**: thin dispatchers bound to the `flash` and `pro` worker tiers.
- **Helper skills (`skills/dsh-playbook`, `dsh-config`, `dsh-status`)**: dispatch guidance, per-session config overrides, and live job status queries.

### Not Included (Handled by DSH Host or External Tools)

- **No built-in hub server or standalone worker runtime**: the local HTTP server, model route resolution, effort clamping, real DSH session lifecycle, and task history UI all live inside the **DeepSeek Harness Desktop** host plugin (`dsh-codex-adapter`). When DSH Desktop is not running, this plugin cannot execute workers on its own and MCP calls return a connection error.
- **No bundled sidecar monitor panel, statusline HUD, or desktop pet**: inspect live sessions, tool calls, and task history directly in the DSH Desktop Web UI.
- **No API key storage**: provider credentials and model routes are managed solely inside DSH Desktop.

## Requirements

1. **DeepSeek Harness Desktop** running locally with [`kaiye2343/dsh-codex-adapter`](https://github.com/kaiye2343/dsh-codex-adapter) installed and enabled (this fork adds DSH `0.3.x (< 0.4.0)` compatibility and extended effort clamping).
2. Valid `flash` / `pro` model routes configured in **DSH Settings → DSH Adapter** (works with official API, account providers, or compatible third-party provider plugins installed in DSH).
3. Click **Install / Update Antigravity** in **DSH Settings → DSH Adapter → Integrations** to sync this bundle to `~/.gemini/config/plugins/dsh-adapter/` (the installer resolves a usable Node 18+ or bundled runtime automatically and migrates legacy loose entries).

## Typical Workflows

- **Single bounded task (blocking)**: call `dsh_run_worker`, then verify `git diff` and test results back in Antigravity.
- **Background run with live oversight**: `dsh_spawn_worker` → `dsh_worker_watch` (incremental cursor stream) → `dsh_worker_message` (`steer` at next step or `interrupt` current turn) → `dsh_worker_result`.
- **Follow-up in the same DSH session**: pass a settled `job_id` to `dsh_worker_continue` to apply review fixes with full session context.
- **Inspection & per-session overrides**: check active jobs and workspace locks via `dsh_worker_status` / `dsh_worker_log`, adjust session defaults via `dsh_worker_config`, or run a minimal route check via `dsh_worker_probe`.

## MCP Tools Exposed (`dsh-adapter_hub`)

| Tool | Description |
| :--- | :--- |
| `dsh_run_worker` | Dispatch a task and block until completion |
| `dsh_spawn_worker` | Start a worker in the background and return `job_id` |
| `dsh_worker_status` | List active jobs, current tool, token usage, and workspace locks |
| `dsh_worker_result` | Fetch final output for a job (with optional wait) |
| `dsh_worker_watch` | Stream incremental tool calls, arguments, results, and text by cursor |
| `dsh_worker_log` | Read bounded event ring for one job |
| `dsh_worker_message` | Send a live correction (`steer` or `interrupt`) to a running worker |
| `dsh_worker_continue` | Continue a settled worker in the same DSH session |
| `dsh_worker_cancel` | Cancel a running job and release its workspace lock |
| `dsh_worker_config` | Inspect or override session tier, effort, mode, route, and policy |
| `dsh_worker_probe` | Run a minimal probe request against a configured model route |

## Bundled Files

```text
dsh-adapter/
├── plugin.json                      # Antigravity plugin manifest
├── mcp_config.json                  # Plugin-scoped MCP config (dsh-adapter_hub)
├── mcp/server.mjs                   # Self-contained thin stdio MCP client
├── assets/logo.jpg                  # Plugin icon
├── rules/AGENTS.md                  # Auto-delegation routing rules
├── agents/
│   ├── ds-flash.md                  # Flash-tier dispatch subagent
│   └── ds-pro.md                    # Pro-tier dispatch subagent
├── skills/
│   ├── dsh-playbook/SKILL.md        # Dispatch & verification guide
│   ├── dsh-config/SKILL.md          # Session configuration command
│   └── dsh-status/SKILL.md          # Live job status command
├── README.md                        # English documentation
└── README.zh-CN.md                  # Simplified Chinese documentation
```

## License & Attribution

- Plugin code is licensed under **MIT**, building on [`zx-yk/dsh-codex-adapter`](https://github.com/zx-yk/dsh-codex-adapter) and [`ZSeven-W/dsh-crew`](https://github.com/ZSeven-W/dsh-crew). See root `LICENSE` and `NOTICE` for full attribution.
- The icon `assets/logo.jpg` is non-commercial fan artwork referencing community CC BY-NC-SA 4.0 Gemini-chan character design sheets.
