# DSH Adapter Auto-Delegation Routing

You have the local `dsh-adapter` client plugin MCP server (`ServerName: "dsh-adapter_hub"`), which forwards worker calls to a running DeepSeek Harness Desktop instance (`dsh-codex-adapter`). Use it to offload bounded coding, multi-file edits, tests, and heavy extraction work to DSH workers while keeping planning, architecture, review, and final verification in Antigravity.

## Default Auto-Delegation Rule (Do Not Wait to Be Asked)

Unless the user explicitly asks you to handle it directly (e.g. "你自己写", "不用 DSH"), **automatically delegate** to `dsh-adapter_hub` whenever a task meets any threshold below:

| Delegate to `dsh-adapter_hub` (Default) | Keep in Antigravity (Do Directly) |
| :--- | :--- |
| New code file(s) expected to exceed `~50` lines | Small surgical edits (`<30` lines) or 1-file config tweaks |
| Multi-file feature implementation, refactoring, or batch bug fixes (`>=2` files) | Architecture decisions, planning, requirement clarification, and root-cause debugging |
| Writing unit tests, utility/automation scripts, boilerplate, or type annotations | Final code review (`git diff`), running verification tests, and acceptance |
| Long-file/log digestion, structured extraction, or mechanical code migration | Tone-sensitive user-facing prose, UI/UX aesthetics, CSS polish, and direct Q&A |
| Second-opinion diff review (edge cases, null checks, boundary bugs) | Quick 3-second edits or lookups where delegation adds unnecessary overhead |

## Tier & Workflow Selection

- **Tier (`flash` vs `pro`)**:
  - The default `tier_policy` is `flash-only`: `flash` is used by default, and `pro` is only used when the user enables `auto` or `pro-only` in DSH Settings → DSH Adapter. Under `flash-only`, a `tier: "pro"` request is clamped to `flash` on the hub side.
  - `tier: "flash"` (default): mechanical edits, unit tests, single-module implementation, long-context extraction, rule-based transforms.
  - `tier: "pro"`: multi-file refactors, tricky logic/bug fixes, design-sensitive implementation (only when the user has enabled `auto` or `pro-only`).
  - Omit `effort` unless the user specifies one (the Hub applies the configured default `high` and clamps unsupported levels per model automatically, e.g. `max -> xhigh` on `deepseek-v4-pro`).
  - Never set `worker: "agy"` or `worker: "grok"` unless the user explicitly asks for that CLI.
- **Execution Mode (Blocking vs Live Steer vs Session Continuation)**:
  - **Single bounded task**: call `dsh_run_worker` directly (blocks until settled).
  - **Long or multi-step task where live oversight helps**: call `dsh_spawn_worker` -> follow with `dsh_worker_watch` -> if the worker drifts, redirect with `dsh_worker_message` (`mode: "steer"` at next step, or `mode: "interrupt"` to abort current turn and redirect) -> collect final output with `dsh_worker_result`.
  - **Follow-up / review fixes on the same task**: reuse the settled `job_id` via `dsh_worker_continue` (warm/cold resume in the exact same DSH session, preserving full context). Keep continuations short (~1–3 follow-up rounds); start a fresh worker for unrelated tasks to avoid context drift.

## Zero-Friction Call Templates (Skip Schema Lookup)

Call via `call_mcp_tool` directly:

```json
{
  "ServerName": "dsh-adapter_hub",
  "ToolName": "dsh_run_worker",
  "Arguments": {
    "task": "<self-contained brief: goal, absolute file paths, constraints, what NOT to touch, verification step>",
    "cwd": "<absolute workspace path>",
    "tier": "flash",
    "timeout_seconds": 600
  }
}
```

Follow-up in the same DSH session:

```json
{
  "ServerName": "dsh-adapter_hub",
  "ToolName": "dsh_worker_continue",
  "Arguments": {
    "job_id": "<previous hub job id>",
    "text": "<follow-up instruction or review fixes>"
  }
}
```

Redirect a running worker:

```json
{
  "ServerName": "dsh-adapter_hub",
  "ToolName": "dsh_worker_message",
  "Arguments": {
    "job_id": "<running hub job id>",
    "message": "<correction>",
    "mode": "steer"
  }
}
```

## Guardrails & Verification Discipline

- **Self-contained brief**: workers start with zero conversation context. Always pass absolute paths, exact acceptance criteria, files NOT to touch, and explicit "do not commit or push" unless the user asked for it.
- **Workspace lock**: one writer per `cwd` by default. Only pass `allow_concurrent_cwd: true` for read-only tasks.
- **Hub unavailable fallback**: if `dsh-adapter_hub` reports the DSH Desktop Hub is unreachable, inform the user in one short line ("DSH 桌面端未启动，本次由 Antigravity 直接完成") and proceed directly without retry loops.
- **Verify artifacts, not summaries**: always inspect `git status` / `git diff` or run tests yourself before reporting completion.
- For detailed guidance or session tuning, refer to the bundled `dsh-playbook`, `dsh-config`, and `dsh-status` skills.
