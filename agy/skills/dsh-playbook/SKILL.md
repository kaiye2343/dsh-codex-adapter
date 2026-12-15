---
name: dsh-playbook
description: How to dispatch well to DSH Hub workers — choosing flash vs pro, writing self-contained briefs, live steering, session continuation, parallelism, verifying results, and guardrails
---

When the user asks how to dispatch work to DSH workers — tier choice, writing a brief, live steering, session continuation, parallelism, verifying results, guardrails — answer from the playbook below. Point to the relevant section rather than reciting it whole.

# DSH Adapter — Dispatch Playbook

How to delegate work to DSH workers cleanly through `dsh-adapter_hub`.

## 1. Choosing a worker

- **`flash`** (default — global `tier_policy` defaults to `flash-only`) — general coding, mechanical edits, lookups/extraction, unit tests, and single- or multi-file implementation.
- **`pro`** — optional heavier reasoning tier; only used when `tier_policy` is switched to `auto` or `pro-only` in DSH Settings (or overridden for the session via `dsh_worker_config`).
- Leave `effort` omitted by default so the configured default (`high`) and per-model automatic effort clamping apply safely.
- **`worker="agy"` / `worker="grok"`** is explicit opt-in only when the user explicitly requests that CLI.

## 2. Writing the brief

Every worker starts with zero conversation context. Make `task` self-contained:
- Absolute paths for every file and directory involved.
- Exact acceptance criteria and verification command/steps.
- What NOT to touch (lockfiles, unrelated modules, generated files).
- Explicit "do not commit, push, or publish" unless authorized.

## 3. Live oversight & persistent session continuation

- **Blocking short task**: `dsh_run_worker`.
- **Long task with live observation**: `dsh_spawn_worker` → `dsh_worker_watch(after=<cursor>)` → `dsh_worker_result`.
- **Correcting a running worker**: `dsh_worker_message` (`mode: "steer"` queues at next step boundary; `mode: "interrupt"` aborts current turn immediately and delivers the correction without losing the session).
- **Review fixes / follow-up**: `dsh_worker_continue(job_id, text)` resumes the exact same DSH session (warm within `idle_release_seconds`, cold via `agents.resume` afterwards). Keep chains short (~1–3 follow-up rounds) to prevent context drift.

## 4. Parallelism & guardrails

- Default: one writer per workspace (`cwd` advisory lock refuses concurrent writers with holder info).
- Pass `allow_concurrent_cwd: true` **only** for read-only tasks.
- Origin-chain depth cap defaults to 3 to prevent recursive delegation loops.

## 5. Verifying results

- Trust artifacts (`git status`, `git diff`, test runs), never just the worker's final summary.
- Every worker session is also inspectable directly inside the DSH Desktop Web UI.

## 6. Tool quick reference (`dsh-adapter_hub`)

| Tool | Purpose |
| :--- | :--- |
| `dsh_run_worker` | Run one task and block until finished |
| `dsh_spawn_worker` | Start a task in the background; returns `job_id` |
| `dsh_worker_status` | Live jobs, current tool, tokens, workspace locks |
| `dsh_worker_result` | Fetch final result (optionally waiting) |
| `dsh_worker_watch` | Stream live tool calls/results/text with cursor |
| `dsh_worker_log` | Read bounded event ring of one job |
| `dsh_worker_message` | Steer or interrupt a running worker |
| `dsh_worker_continue` | Continue a settled worker in the same DSH session |
| `dsh_worker_cancel` | Cancel a job and release its cwd lock |
| `dsh_worker_config` | Read/update session tier, effort, route, policy |
| `dsh_worker_probe` | Test one configured provider/model route |
