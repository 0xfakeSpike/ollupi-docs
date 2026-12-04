# 工作区

工作区（workspace）是项目身份，不再等同于某个环境里的固定目录。GitHub 项目工作区保存 repository URL；每条会话选择执行环境，并在该环境下使用自己的 managed checkout。`workspace` provider 的命令和文件工具在这个 checkout 中运行。scratch、hub 与尚未迁移的本地导入仍带固定环境。工作区还保存说明、provider 取舍和类型（`project`、`scratch` 或 `hub`）。见[持久化](/zh/engine/persistence#表和关系)、[网关协议](/zh/integrate/protocol/workspaces)、[沙箱](/zh/engine/sandbox)。

## 为什么这样设计

- **工作区和执行环境分别选择。** 同一个 GitHub 项目可以在多个环境运行，每个环境各自保存检出副本。
- **数据挂在工作区 ID 上。** 会话、记忆和定时任务都通过这个 ID 关联项目。
- **约定和工具取舍跟着项目走。** 项目约定写进 `Instructions`，哪些 provider 的工具可用也按工作区设，不用改部署配置。
- **只归档，不删除。** 归档后开不了新会话和新的一轮，数据都留着。
- **权限多一层，按项目区分。** 一个项目里批准的"总是允许"不影响别的项目，见[权限分层](/zh/engine/permissions#权限分层)。
- **改动先冻结再审批。** 程序、目录、diff 和哈希在判定之前算好，批准的就是这一份。

工作区会收窄命令目录和写入范围；只读工具仍可接收绝对路径，但最终是否可读由当前环境 provider 的 `Box.CheckRead` 决定。

## 机制

### 一个工作区是什么

`account.Workspace` 保存 ID、名称、GitHub 地址、种类、说明、provider 开关、权限和归档时间。导入本地已有目录时暂存原目录和对应环境；第一次在该环境准备 repository 后会把它复制到 managed checkout，并清空工作区的 `Root`。通过仓库地址新建的项目从一开始就没有固定目录。

新会话为项目选择一个执行环境。没有指定项目时，会话使用所选环境自带的临时工作区。没有指定环境时优先使用导入目录所在环境，其次使用用户的第一个环境。会话和子 agent 保留创建时的环境。

### 说明、provider 与类型

`workspaces` 表上有三列（迁移 `0006`、`0007`）：`instructions text NOT NULL DEFAULT ''`、`providers text NOT NULL DEFAULT '{}'`（检查 `json_valid`）、`kind text NOT NULL DEFAULT 'project'`。

| 协议方法 | 参数 | 校验 |
| --- | --- | --- |
| `workspace/updateInstructions` | `instructions` | 去首尾空白；超过 20000 字符（`maxInstructionsRunes`）报错 |
| `workspace/updateProviders` | `enabled[]`、`disabled[]` | 名字必须是用户能看到的 provider，否则 `policy.ErrInvalidSettings` |

两个方法都在 `app/owned.go`，改完在 `workspace/changed` 里发出新的 `WorkspaceRow`。

**说明进系统提示词。** 非空的 `Instructions` 由 `run.input` 交给 `prompt.System`，在角色规则之后成为 `# WORKSPACE INSTRUCTIONS` 一节，所有角色（含子 agent）都有；它只是提示词，不参与权限判定，见[系统提示词](/zh/engine/context#系统提示词)。

**provider 取舍是一层权限。** `account.Layers` 在用户设置和会话之间插入 `"the providers of this workspace"`，`Without` 是部署的 opt-in 减 `enabled` 加 `disabled`，disabled 胜出；这一层只减不加，按 provider 算，禁掉一个 provider 会连它的全部工具一起去掉，见[权限分层](/zh/engine/permissions#权限分层)。

### hub 工作区

工作区种类为 `project`、`scratch` 或 `hub`。部署启用 hub 工具时，`workspace/startHub` 首次在第一个环境为用户创建中枢，后续返回同一个工作区。

hub 里的会话以 `hub-main-agent` 运行：`app.queue`（`app/turns.go`）在会话属于 hub 工作区、且自己没有角色时选它。`HubMain` 是主 agent，`Own` 层去掉 `subagents` 和 `browser`，其余 provider（含工作区工具）照用户和工作区设置来，规则要求它把命令和文件限制在这个工作区的文件夹里。工具来自 `hub` provider：`list_workspaces`、`start_conversation`、`send_message`、`list_conversations`、`read_conversation`、`add_todo`、`update_todo`、`list_todos`。它把任务交给项目工作区里的会话（不能交给另一个 hub），再读回进展，见 [hub 工作区](/zh/engine/hub)。

### 添加

`workspace/add` 保存规范化的 GitHub 仓库地址。传入 `path` 时，Ollupi 通过对应环境的 `Box.Directory` 校验已有目录；也可用 `workspace/linkRepository` 给旧项目补上仓库链接。

环境首次使用项目时，Ollupi 通过该环境的 `sandbox.Box`，在第一个 root 下的 `repositories/<owner>/<repo>` 检出仓库。已有目录必须包含 `.git` 且 `remote.origin.url` 指向同一 GitHub repository，才会复用；否则拒绝覆盖。

旧目录导入只在它所属环境首次准备时迁移：要求是独立、自包含的 Git checkout，没有 alternates；Ollupi 用 `cp -pPR` 复制完整工作树、暂存区、未跟踪与忽略文件到临时目录，校验后原子发布为 managed checkout，再清空数据库里的旧 `Root`。原目录始终保留，不移动也不删除。其他环境不会复制这个导入，而是自行 clone。私有仓库凭据必须在实际执行 clone 的 provider/runner 中可用。

### 一轮里的工作区

`run` 读出会话的工作区后，先调用 `App.PrepareWorkspace`。repository project 在会话的 `threads.environment_id` 中解析或创建 checkout，返回这一步实际使用的 `Root`；其他工作区使用保存的目录。随后 `tool.Caller`、系统提示词和权限层都使用这个准备后的工作区。

### 工具怎样用工作区

每次调用经 `Options.Boxes(ctx, caller.User, caller.Environment)` 取会话所在环境的 Box。scratch 根目录来自 `Box.Roots()`；项目用已经准备好的 `Root`，再由 `Box.Directory`、`Canonical` 与各项 Check 验证。路径、网络、可升级执行和输出限制都是 provider 的 `Box` 契约。

| | 项目工作区 | 环境自带的临时工作区 |
| --- | --- | --- |
| 相对路径的基准 | 工作区根目录 | `Box.Roots()` 的第一个 |
| 工具显示的路径 | 根目录之内相对工作区根，之外绝对 | 绝对路径 |
| 命令能在哪运行、文件能写哪里 | 工作区根目录之内，再受沙箱规则限制 | `Box.Roots()` 之内，再受沙箱规则限制 |

`Box.Roots()` 是 provider 交给环境的根。引擎不假设它在宿主文件系统上的布局，也不实现 Seatbelt/full-access 模式；本机 Mac runner、Cloudflare 或其他 provider 各自决定 `Directory`、`CheckRead`、`CheckWrite`、`Run` 与 `CanEscalate` 的语义。

### 权限

工作区在权限分层里占两层：工作区设置（`workspace/updatePermissions` 改它，先校验单层和合并后的结果）和 provider 取舍。审批时选"总是允许"，规则写进工作区设置；会话不在工作区时写进会话设置；子 agent 的调用写进子会话自己的工作区，不在工作区时写进子会话自己的设置，见[权限分层](/zh/engine/permissions#权限分层)。

### 归档与搬家

归档的工作区不能再开新会话，会话也不能再开始新的一轮（`account.ErrWorkspaceArchived`，协议上 `-32014`），数据还在，取消归档或重新添加同一个仓库就恢复。已有导入目录的项目可用 `workspace/move` 经目录所在环境的 `Box.Move` 把文件夹搬到已存在的空文件夹，再改根目录；工作区里还有没结束的轮次时拒绝（`ErrWorkspaceBusy`），因为那些轮次的调用里写着旧路径。

### 别处怎样用工作区

| 功能 | 怎样用 |
| --- | --- |
| 记忆 | 范围 `workspace` 的记忆只进这个工作区的会话，见[记忆](/zh/engine/memory) |
| 搜索 | `search` 带 `workspaceId` 只搜一个工作区，见[搜索](/zh/engine/search) |
| 会话、待办 | `thread/list` 按 `workspaceId` 过滤，待办可挂到工作区，见[网关协议](/zh/integrate/protocol/threads) |
| 用量 | `usage` 表按 `workspace_id` 记账，`groupBy` 可为 `workspace`，见[模型接入](/zh/engine/models#用量) |

## 工作区工具

两段式的 `run_command`、`claude`、`edit_file`、`write_file` 有 `Content` 和 `Prepare`，判定前冻结执行内容；只读的三个只有 `Content`，按路径过权限、可并行。框架见[工具系统](/zh/engine/tools)。

`host.New` 自己用 `workspace.New(Options{Config, Boxes})` 建这个提供者，放进每个用户的内置工具，宿主不再往 `host.Config.Tools` 里加它。`Boxes` 是 `environment.Boxes.In`，按会话的环境给 Box；`Config` 来自 `host.Config.Commands`，只管所有环境共用的三项：

| 配置项 | 默认 | 作用 |
| --- | --- | --- |
| `command_timeout_sec` | 30 | 命令默认超时 |
| `max_command_timeout_sec` | `max(600, command_timeout_sec)` | 模型能要的最长超时，也是 `claude` 的默认值 |
| `command_blacklist` | 空 | 命中就在 `Prepare` 阶段拒绝，见[命令解析](/zh/engine/permissions#命令解析) |

命令在哪里跑、受什么限制（网络、禁读路径、输出上限等）是环境 provider 的事。核心只依赖 `pkg/sandbox/contract.go`，不再有 `sandbox.Config` 或内置本机 provider。

工具的描述对所有会话是同一份：`run_command` 说它在会话的环境里运行，`work_dir` 默认是项目根目录、不在项目里时是环境文件夹，具体是哪个环境、什么限制、能否申请全权，让模型看系统提示词的 `# ENVIRONMENT`（`workspace.Describe`）。

::: info 演进
以前这个提供者由宿主用 `workspace.New` 建好放进 `Tools`，配置里还有 `workspace_dirs`（不在工作区的命令目录，默认 `<home>/scratch`）和沙箱的各项（`sandbox_mode`、`network`、`allowed_domains`、`deny_read`、`max_output_bytes` 等），命令目录和沙箱规则直接写进 `run_command` 的描述。环境变成提供者的沙箱之后，这些都归了提供者：不在工作区的命令在各自环境的文件夹里跑，文件夹在哪由提供者决定（桌面端把默认身份的第一个环境放在 `<home>/scratch`）。
:::

### 命令

参数：`program`（argv0）、`args`、`work_dir`（在根目录之内）、`timeout_sec`（1 到 `max_command_timeout_sec`，不填用 `command_timeout_sec`）、`env`、`sandbox_permissions`（`use_default` 或 `require_escalated`）、`justification`（要全权时必填）。provider 的 Box 不支持升级执行时，`require_escalated` 被拒绝。

`Content` 给出 `Text`、`Match` 和拆开的 `Parts`；`Prepare` 解析 `work_dir`、黑名单、升级请求与可执行文件，再写冻结内容。执行时路径变了就拒绝。结果是 `CommandOutput`，退出码非 0 不算工具失败；provider 若截断输出，会在结果中标记，核心不再声明统一的 `MaxOutputBytes` 默认值。

### 读文件和搜索

三个只读工具不冻结、不需审批（除非规则要求）；路径过 `Box.CheckRead`，禁读路径在任何模式下都不读。

| 工具 | 参数 | 行为 |
| --- | --- | --- |
| `read_file` | `path`、`offset`（从 1 起）、`limit`（默认和上限 2000） | 带行号，每行最多 2000 字符，文本最多 256 KiB；扫描到 64 MiB 还没数完行时 `totalLinesAtLeast` 为真 |
| `glob` | `pattern`、`path` | 按修改时间新的在前，最多 500 个；命中更多或遍历被截断时 `truncated` 为真 |
| `grep` | `pattern`（RE2）、`path`、`include`、`ignore_case`、`files_only`、`context`（最大 10） | 最多 300 行或 500 个文件，每次出现的那行最多显示 500 字符，跳过大于 8 MiB 的文件 |

模式用 `doublestar` 校验和匹配；两个搜索共用一个遍历器（`walk.go`）：跳过 `.git`，不进目录链接，忽略规则从最近的含 `.git` 上层目录逐层读 `.gitignore` 和 `.git/info/exclude`。一次调用最多走 `maxWalkEntries` = 200,000 个条目，超过就停下并把 `truncated` 置真，已经找到的照常返回，不是报错；读不了的目录计入 `skipped`。

### 改文件与 claude

`edit_file` 收 `path` 和 `edits[]`（`old_text`、`new_text`、`replace_all`），`write_file` 收 `path` 和 `content`。两者都是两段式：路径过 `Box.CheckWrite`，目标已存在时必须是普通文件、不超过 2 MiB、合法 UTF-8，新内容用 `go-udiff` 算 diff（上下文 3 行）作为权限内容的 `Text`；执行时（`runFile`）重算，哈希都对上才经 `Box.WriteFile` 写入。

`edits` 按顺序应用，每一条作用在上一条的结果上；`old_text` 在文件里出现多次又没设 `replace_all` 时整批不写，错误里给出出现的行号，找不到时给出最接近的文本，两者都建议重读文件、逐字复制。`edit_file` 只能改已存在的文件，文件不存在时提示用 `write_file`；结果是 `FileOutput`，带 `created`、`added`、`removed` 和这次的 diff。

`claude` 把自包含的任务交给 Claude Code，在会话的 Box 里、项目目录下运行，参数是 `prompt`、`work_dir`、`timeout_sec`（默认 `max_command_timeout_sec`）。命令行固定带 `--permission-mode acceptEdits`、`--allowedTools "Bash(go test *)"`、`--max-budget-usd 2`；它要网络和主目录里的设置，沙箱不允许，所以 Box 能全权时总以全权准备，结果取 JSON 的 `result`、`is_error` 等字段加 `work_dir`。

### 审批前冻结的内容

冻结内容是 `workspace.Prepared`，编码成 JSON 记进 `ToolCall.Prepared`（协议里是 `preparedExecution`）；批准后不再判定，执行时由 `prepared.go` 的 `validatePrepared` 核对 `SettingsDigest`、`ArgumentsDigest`、`Cwd`、`Program` 和 `Files[].Before`/`After`，任何一项不一致就不执行。

## 边界与已知问题

- **添加时只验证导入目录，checkout 在首次使用才建立。** clone 凭据、已有目的目录冲突或 repository origin 不匹配都会让那条会话准备失败。
- **项目根不是读取边界。** 读取工具可接收项目外的绝对路径，但每次都要通过当前 provider 的 `Box.CheckRead`；能读到哪里不是引擎统一保证的，见[沙箱](/zh/engine/sandbox#边界与已知问题)。
- **说明只是提示词。** 写什么都不改变权限判定，模型不遵守时没有东西拦住它；上限 20000 字符。
- **provider 取舍只能减，而且按 provider 算。** `enabled` 只在部署列进 opt-in 时起作用，`disabled` 一定生效；不能只留某个 provider 的一部分工具。
- **归档的 hub 也占着位置。** 找"另一个 `kind = hub`"时不看归档时间，要换 hub 得先把旧的设回 project。
- **repository project 可跨环境，checkout 不共享。** 每条会话的环境创建自己的 managed checkout；scratch、hub 与尚未迁移的本地导入仍固定环境。删环境仍会被使用它的会话或固定工作区阻止。

## 代码位置

| 仓库 | 路径 | 职责 |
| --- | --- | --- |
| ollupi | `account/account.go` | `Workspace`、`WorkspaceKinds`、`Providers`、`Instructions`、`Layers`、`ErrWorkspaceArchived` |
| ollupi | `app/owned.go`、`app/threads.go`、`app/turns.go`、`app/settings.go` | 工作区、会话环境、角色与权限 |
| ollupi | `app/places.go`、`app/checkouts.go` | managed checkout、clone/reuse、导入复制与 `PrepareWorkspace` |
| ollupi | `run/run.go`、`run/model.go`、`run/tools.go`、`prompt/system.go` | 组装权限层、`launch` 继承；`# WORKSPACE INSTRUCTIONS`、`# ENVIRONMENT` 与 `# PROJECT` |
| ollupi | `agent/agent.go`、`tool/builtin/hub/hub.go` | `HubMain` 角色、`HubProvider`；`hub` provider 的八个工具 |
| ollupi | `tool/builtin/workspace/`、`gateway/owned.go`、`gateway/protocol.go` | 工具、冻结与核对；`workspace/*` 方法、参数类型、`secondHub` 与 `noHub` |
| ollupi | `store/sqlite/migrations/0030_workspace_github_url.sql`、`0031_repository_workspaces.sql` | repository URL、可空环境与 `threads.environment_id` |
