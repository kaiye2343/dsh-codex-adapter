# DSH Adapter（及其大肥鱼？！）

**简体中文** | [English](README.md)

<p align="center">
  <img src="assets/logo.jpg" alt="DSH Adapter for Antigravity Icon" width="220" />
</p>

让 **Google Antigravity** 直接调用本机正在运行的 **DeepSeek Harness Desktop（DSH）** 执行编码、重构、测试等任务：Antigravity 专注规划与复核，具体实现交由 DSH 内的真实 Agent 会话完成，支持后台追踪、中途纠偏与原会话续聊。

## 职责边界（包含什么 / 不包含什么）

### 本插件包含（Antigravity 客户端侧）

- **薄 MCP stdio 客户端（`mcp/server.mjs` + `mcp_config.json`）**：在 Antigravity 中注册服务 `dsh-adapter_hub`，暴露 11 个 worker 调度与查询工具，将调用通过本机回环 HTTP 转发给正在运行的 DSH 桌面端。
- **委派规则（`rules/AGENTS.md`）**：明确 Antigravity 与 DSH worker 之间的分工阈值（大块实现、跨文件改动、单测脚本默认委派；架构规划、小幅微调与最终 `git diff` 复核留在 Antigravity）。
- **子代理定义（`agents/ds-flash.md`、`agents/ds-pro.md`）**：分别对应 `flash` / `pro` 档位的轻量转发子代理。
- **辅助 Skills（`skills/dsh-playbook`、`dsh-config`、`dsh-status`）**：派发规范、会话级配置读写与实时任务状态查询。

### 本插件不包含（由 DSH 宿主或其他组件负责）

- **不自带 Hub 服务或独立 worker 运行时**：本地 HTTP 服务端点、模型路由解析、推理强度夹逼（如 `0.3.x（< 0.4.0）` 与第三方渠道插件适配）、真实 DSH 会话创建与历史看板全部运行在 **DeepSeek Harness Desktop** 内的宿主插件里。DSH 桌面端未运行时，本插件无法独立执行任务，MCP 工具会直接返回连接不可达错误。
- **不自带侧边栏监控面板、状态栏 HUD 或桌面宠物**：运行中的 worker 会话、工具调用过程与历史记录直接在 DSH 桌面端 Web UI 中查看。
- **不存储或托管模型 API Key**：所有模型凭据和渠道配置均复用 DSH 桌面端已有配置。

## 使用前提

1. 本机已安装并正在运行 **DeepSeek Harness Desktop**，且已在 DSH 中安装并启用 [`kaiye2343/dsh-codex-adapter`](https://github.com/kaiye2343/dsh-codex-adapter)。
2. 在 DSH 的 **设置 → DSH Adapter** 中确认 `flash` / `pro` 档位对应的可用模型路由（支持 DSH 内已配置的官方 API、账号或兼容第三方模型插件渠道）。
3. 在 DSH 的 **设置 → DSH Adapter → 集成** 中点击 **安装 / 更新 Antigravity**，将本插件同步至 `~/.gemini/config/plugins/dsh-adapter/`（安装器会自动解析可用的 Node 18+ 或 DSH 内置运行时，并清理旧版散落配置）。

## 常用工作流

- **单次受限任务（阻塞等待）**：直接调用 `dsh_run_worker`，完成后回到 Antigravity 检查 `git diff` 并跑测试。
- **长任务后台追踪与纠偏**：用 `dsh_spawn_worker` 启动后台任务 → 用 `dsh_worker_watch` 按游标拉取实时工具调用与输出 → 方向跑偏时用 `dsh_worker_message`（`steer` 下一步生效 / `interrupt` 打断当前回合）纠偏 → 用 `dsh_worker_result` 获取最终结果。
- **原会话续聊返工**：审查发现问题后，对已结束的 `job_id` 调用 `dsh_worker_continue`，在同一个 DSH 会话中继续修改（热会话期内直接续跑，释放后由宿主恢复）。
- **状态检查与会话覆盖**：使用 `dsh_worker_status` / `dsh_worker_log` 查看运行中任务与工作区锁，用 `dsh_worker_config` 临时调整当前会话的档位、推理强度或路由，用 `dsh_worker_probe` 做最小探测。

## 暴露的 11 个 MCP 工具（`dsh-adapter_hub`）

| 工具名 | 说明 |
| :--- | :--- |
| `dsh_run_worker` | 派发任务并阻塞等待结果 |
| `dsh_spawn_worker` | 后台启动任务并立即返回 `job_id` |
| `dsh_worker_status` | 查看在线任务、当前工具、Token 消耗与工作区锁 |
| `dsh_worker_result` | 读取任务最终输出（支持可选等待） |
| `dsh_worker_watch` | 按游标增量追踪运行中任务的工具调用、参数与输出 |
| `dsh_worker_log` | 读取指定任务的有界事件日志 |
| `dsh_worker_message` | 向运行中的 worker 发送纠偏消息（`steer` / `interrupt`） |
| `dsh_worker_continue` | 在同一 DSH 会话中继续已结束的 worker |
| `dsh_worker_cancel` | 取消运行中的任务并释放工作区锁 |
| `dsh_worker_config` | 查看或临时覆盖本会话的档位、推理强度、模式与路由 |
| `dsh_worker_probe` | 对指定或已绑定的模型路由发送极小探测请求 |

## 插件目录结构

```text
dsh-adapter/
├── plugin.json                      # Antigravity 插件清单
├── mcp_config.json                  # 插件内 MCP Server 配置（dsh-adapter_hub）
├── mcp/server.mjs                   # 独立打包的薄 MCP stdio 客户端
├── assets/logo.jpg                  # 插件图标
├── rules/AGENTS.md                  # 自动委派路由规则
├── agents/
│   ├── ds-flash.md                  # flash 档位转发子代理
│   └── ds-pro.md                    # pro 档位转发子代理
├── skills/
│   ├── dsh-playbook/SKILL.md        # 派发与验收说明
│   ├── dsh-config/SKILL.md          # 会话配置命令
│   └── dsh-status/SKILL.md          # 任务状态查询命令
├── README.md                        # English documentation
└── README.zh-CN.md                  # 简体中文说明
```

## 许可与署名

- 插件代码采用 **MIT** 许可证，基于 [`zx-yk/dsh-codex-adapter`](https://github.com/zx-yk/dsh-codex-adapter) 与 [`ZSeven-W/dsh-crew`](https://github.com/ZSeven-W/dsh-crew) 维护和适配，完整署名见仓库根目录的 `LICENSE` 与 `NOTICE`。
- 图标 `assets/logo.jpg` 为非商用同人二次创作形象（Gemini 娘基础设定参考自社区 CC BY-NC-SA 4.0 公开设定图，仅限非商业署名分享使用）。
