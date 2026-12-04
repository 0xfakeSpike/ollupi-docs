# 技能与 MCP

技能和 MCP 都把部署外的能力交给模型。技能是每用户保存的一组说明与资源文件；MCP 是每用户配置的工具服务。两者最终都进入这个用户的工具集，但生命周期不同：技能 package 持久化在 SQLite 中，激活时把说明作为对话 artifact；MCP 客户端按用户连接并把远端工具包装成 provider。

## 技能 package

`host.New` 总会注册内置 `skills` provider。技能由客户端管理并保存在 `store.sqlite` 的 `skills`、`skill_roles` 和 `skill_files` 表中，不依赖宿主文件目录。

一个 `skill.Package` 包含：

| 字段 | 约束 |
|---|---|
| `Name` | 1–64 个小写字母、数字与连字符 |
| `Description` | 必填，最多 1024 rune |
| `Version` | 可选 |
| `Instructions` | 必填，最多 20000 rune、500 行 |
| `Roles` | 至少一个当前角色，不能重复 |
| `Files` | 最多 200 个可读 UTF-8 文件；说明与文件合计最多 2 MiB |

资源路径必须是 package 内的相对路径，不能是 `SKILL.md`，允许的扩展名包括 `.md`、`.txt`、`.json`、`.yaml`、`.yml`、`.toml`、`.go`、`.py`、`.js`、`.ts`、`.sh`。保存时按内容计算 digest。

可分配的角色只有六个：

- 主角色：`full-main-agent`、`compact-main-agent`、`hub-main-agent`；
- 子 agent：`general-sub-agent`、`explore-sub-agent`、`verify-sub-agent`。

保存 package 时，其他角色名会被拒绝。

## 客户端管理技能

| 方法 | 作用 |
|---|---|
| `skill/parse` | 把客户端读到的 Agent Skills 文件夹解析成可保存字段，并列出跳过的文件 |
| `skill/list` | 列出当前用户的技能与角色、资源元数据 |
| `skill/read` | 读取完整说明和文件 |
| `skill/set` | 新增或整体替换一个 package |
| `skill/delete` | 删除一个 package |
| `skill/changed` | 保存或删除后的通知 |

`skill/parse` 接收 folder 名和 base64 文件；`SKILL.md` 的 frontmatter/正文只负责导入，保存后以结构化 package 为事实。`app.SetSkill` 会以当前 `agent.Names` 校验角色，因此旧角色名会被拒绝。

## 技能怎样进入一轮

`skills` provider 暴露三个只读工具：

| 工具 | 作用 |
|---|---|
| `list_skills` | 只列调用者角色拥有的技能 |
| `activate_skill` | 校验角色，返回元数据，把完整 instructions 作为 `agent_skill` artifact 写入会话 |
| `read_skill_resource` | 分页读取技能列出的资源，默认 12000、最多 30000 rune |

激活有资源文件的技能时，provider 通过会话环境的 `sandbox.Box` 把文件写入第一个 root 下的 `.ollupi/skills/<name>`，并用 `.digest` 避免重复写同一版本。文件在哪里、能否执行、能否联网都由该环境的 provider 决定；引擎没有宿主本地技能目录。

artifact 随 `ToolResult` 落库，重启后仍在。提示词按角色列出可用技能；激活后的说明在上下文窗口预算内保持有效。支持文件仍需用返回的目录或 `read_skill_resource` 按需读取。

技能属于用户。工作区的 provider 开关可以整体禁用 `skills` 工具，但不会改变数据库里保存的 package。角色和权限的细节见[执行模型](/zh/engine/execution#子-agent)与[审批与权限](/zh/engine/permissions)。

## MCP 服务器

MCP 服务器按 `(user_id, name)` 保存。支持两种传输：

| 传输 | 配置 |
|---|---|
| stdio | `Command`、`Args`、`Env` |
| Streamable HTTP | `URL`、`Headers` |

`Command` 与 `URL` 必须且只能给一个；`Args`/`Env` 只配 stdio，`Headers` 只配 HTTP。名字匹配 `^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$`，不能含 `__`，也不能与内置或部署 provider 重名。

客户端通过 `mcpServer/list`、`mcpServer/set`、`mcpServer/delete` 管理，变化走 `mcpServer/changed`。写入或删除会让 `mcp.Users` 关闭该用户现有的一组连接，下一次取工具时按最新配置重连。

## MCP 连接与工具

`host.New` 创建 `mcp.Users`，把部署自定义 provider、内置 provider、在线设备声明的 provider 和用户 MCP server 合成工具集。当前内置部分包括：

- `workspace`、`plan`、`user_input`、`deferred_tools`、`subagents`、`context`、`memory`、`web`、`skills`、`cron`；
- `Hub` 打开时再加 `hub`；

`deferred_tools` 暴露延迟加载工具注册表；调用方需要某个延迟工具时再把它载入当前会话。

stdio server 在用户第一个环境的 `Box` 中启动，工作目录是 `Box.Roots()[0]`；HTTP server 通过该 Box 的 transport 访问。连接、initialize 和 `tools/list` 合计限时 30 秒，每个用户缓存一组会话。单条 MCP 消息最多 32 MiB，单次工具调用默认限时 5 分钟。

远端工具名是 `<server>__<tool>`。不合法或重复的工具只跳过自己，并出现在 `skippedTools`；连接失败的 server 出现在 `mcpServer/list` 的 `error`。MCP 返回的 `structuredContent` 原样作为输出；否则把文本 content 合并，图片、音频和资源以简短占位或文本表示。最终仍受工具集的输出与错误截断限制。

调用会附带 `ollupi/caller` 元数据，包括 `threadId`、可选 `workspaceId`，子 agent 调用还带 `subagent: true`。

## 权限与工作区

MCP 的 `readOnlyHint` 与 `openWorldHint` 不被信任为审批依据，因此默认按“非只读、开放世界”处理；`destructiveHint` 与 `idempotentHint` 只作为描述信息交给模型。`on-request` 与 `untrusted` 在没有规则命中时会询问用户，`never` 直接运行。规则使用完整工具名 `<server>__<tool>`。

工作区有两处影响技能和 MCP：

- `Instructions` 进入该工作区所有角色的系统提示词；
- provider `Enabled`/`Disabled` 按 provider 整块收窄工具。`disabled` 优先，不能只开放一个 provider 的部分工具。

GitHub 项目可在不同线程环境里运行；技能资源写入当前线程选中的环境。MCP stdio server 则固定从该用户的第一个环境启动，这两者不要混淆。

## 失败与清理

- `mcpServer/list` 会触发连接，并报告 `connected`、工具数、`skippedTools` 与 `error`。
- 已连接 server 掉线后，下一次取工具时该用户整组重连；修改或删除任一配置也会整组重建。
- `Host.Close` 关闭每个用户的 MCP 会话、打开的 Box 和 store。
- 技能 package 的坏数据在 `skill/set` 时被拒绝，不会进入持久化或影响宿主启动。
- 某环境没有 root 时，带资源文件的技能无法 materialize，但无文件技能仍可激活。

## 代码位置

| 路径 | 职责 |
|---|---|
| `skill/skill.go`、`skill/folder.go` | package 校验、digest、文件夹导入、资源分页 |
| `app/skills.go`、`store/sqlite/skills.go` | 每用户技能读写 |
| `tool/builtin/skills/tools.go` | 三个技能工具与资源 materialize |
| `gateway/owned.go`、`gateway/protocol.go` | `skill/*` 与 `mcpServer/*` |
| `agent/agent.go` | 六个当前角色及 provider 白名单 |
| `tool/mcp/servers.go`、`session.go` | 每用户连接、传输、工具包装与状态 |
| `tool/kit/kit.go` | provider 合并、延迟加载与输出限制 |
| `account/account.go`、`app/owned.go` | MCP 配置、工作区 provider 层 |
| `store/sqlite/migrations/0019_skills.sql`、`0020_user_skills.sql`、`0028_general_skills.sql` | 当前技能持久化的演进 |
