---
name: dsh-config
description: Show or set this session's DSH worker defaults (tier / effort / provider / mode / timeout / on-off)
---

Parse the arguments given after this command into key=value pairs: `enabled=true|false`, `tier=flash|pro`, `effort=off|minimal|low|medium|high|xhigh|max`, `mode=auto|hub|standalone`, `timeout=<seconds>`, `policy=auto|flash-only|pro-only`, `escalate=true|false`, `origin_depth_limit=<1-32>`, `preset_flash=<preset id|default>`, `preset_pro=<preset id|default>`, `flash_provider=<id>`, `flash_model=<id>`, `pro_provider=<id>`, `pro_model=<id>`, `reset`. Map them onto the `dsh_worker_config` tool on MCP server `dsh-adapter_hub` (`tier`→`default_tier`, `effort`→`default_effort`, `timeout`→`default_timeout_seconds`, `policy`→`tier_policy`, `escalate`→`escalate_on_failure`, other fields pass through unchanged) and call it; with no arguments, call `dsh_worker_config` with `{}` to read the current configuration. Then show the returned configuration (including `hub_reachable` and `bindings`) as one compact table and name the fields that changed. Reply in the language the user is writing in. Do nothing else.
