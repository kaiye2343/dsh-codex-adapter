---
name: dsh-status
description: Show live status of DSH worker jobs and workspace locks
---

Call `dsh_worker_status` on MCP server `dsh-adapter_hub` and present the result as one compact table: job id, tier/model/effort, status (including current tool), progress, tokens, and task summary. If there are no jobs, say so in one line. Reply in the language the user is writing in. Do nothing else.
