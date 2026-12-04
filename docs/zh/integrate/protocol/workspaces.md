# 工作区与执行环境

项目工作区代表一个 GitHub 仓库。执行环境决定会话的命令和文件操作在哪个沙箱运行。同一个项目可以在不同环境打开，各环境按需检出仓库并复用自己的副本。

## 概念与状态

`environment/list` 返回已有环境、事件序号和当前部署提供的沙箱。每个用户的第一个环境不可删除。可用的提供者由部署配置决定。Cloudflare bridge 配置后才会提供 Cloudflare 沙箱，Desktop 也可以继续打开已有的本机环境。

`thread/start` 接受 `workspaceId` 和 `environmentId`。只有带 `githubUrl` 的 repository project 可为新会话选择任意属于本人的环境；scratch、hub 和未链接仓库的旧固定目录 project 只能用保存的环境。省略环境时使用工作区保存的导入环境，没有时使用用户的第一个环境。省略工作区时使用所选环境的 scratch 工作区。会话始终保存创建时的工作区和环境，子 agent 继承两者。

`workspace/list` 返回保存的工作区描述。新登记的仓库可以还没有检出，因此 `rootPath` 和 `environmentId` 可以是空字符串。需要某个环境里的绝对路径时使用 `workspace/resolve`。

### 工作区的种类

| `kind` | 用途 |
| --- | --- |
| `project` | 项目。当前 `workspace/add` 新建的是 GitHub repository project；旧固定目录 project 可通过 `workspace/linkRepository` 补上仓库链接，链接前仍固定在原环境。 |
| `scratch` | 环境自带的临时工作区。 |
| `hub` | 用户的中枢工作区，由 `workspace/startHub` 按需创建。 |

## 典型流程

1. 调用 `workspace/add`，例如传入 `{"githubUrl":"https://github.com/OWNER/REPO.git"}`，保存返回的 `workspace.id`。
2. 从 `environment/list` 选择环境。调用 `thread/start` 时同时传入 `workspaceId` 和所选的 `environmentId`。
3. 需要读取该环境下的工作区路径时，向 `workspace/resolve` 传入相同的两个 ID。访问文件、Git 改动或终端时也传入该环境 ID。

## 工作区的方法

以下方法的写操作成功时都发 `workspace/changed`，载荷是写之后的整行；工作区不存在或属于别的用户时都返回 `-32004`，比如 `store: workspace <id>: store: not found`。

### workspace/list

| 参数 | 无 |
|---|---|
| 结果 | `data: WorkspaceRow[]` |

列出用户的工作区及事件序号 `seq`。归档状态见 `archivedAt`。

### workspace/add

| 参数 | 类型 | 说明 |
|---|---|---|
| `githubUrl` | string | GitHub 仓库的 HTTPS 或 SSH clone 地址 |
| `name?` | string | 工作区名称。省略时使用仓库名或导入目录名 |
| `path?` | string | 导入一个已有目录。省略时仅登记仓库，检出延后到环境首次使用项目时 |
| `environmentId?` | string | 导入目录所在的环境。省略时使用第一个环境 |

结果是 `workspace: WorkspaceRow`。同一个用户再次添加同一个仓库时会返回已有项目。已有项目已归档时会恢复。

### workspace/linkRepository

传入 `workspaceId` 和 `githubUrl`，为已有项目补上仓库链接。返回 `workspace: WorkspaceRow` 并保留原目录和会话。每个仓库在同一用户下只对应一个项目。

### workspace/resolve

传入 `workspaceId` 和可选的 `environmentId`，返回在该环境解析后的 `workspace: WorkspaceRow`。首次使用时可能触发检出。返回的 `rootPath` 和 `environmentId` 描述这次解析结果，工作区的持久化记录保持原值。

### workspace/rename

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `name` | string | 去掉首尾空白后 1 到 120 字符，否则 `-32602` |

结果是 `workspace`。只改名称，不动文件夹。

### workspace/move

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `path` | string | 目标文件夹，必须已经存在且为空 |

适用于已有导入目录的项目。结果中的 `rootPath` 为新位置。

引擎按这个顺序处理，任何一步不满足就停下：

| 步骤 | 不满足时 |
|---|---|
| 工作区存在、属于这个用户 | `-32004` |
| 在工作区所在的环境里规范化 `path`，它必须存在、是文件夹 | `-32602` `invalid path: …` |
| 工作区里没有不空闲的会话（进行中、排队或在等审批、等回答），也没有另一次搬家在进行 | `-32016` `workspace <名称>: a conversation in the workspace has a turn in progress or queued; interrupt it first` |
| `path` 和当前根目录是同一个文件夹 | 直接返回当前这一行，什么都不做，**不发通知** |
| `path` 不在工作区自己里面 | `-32602` `… is inside the workspace` |
| `path` 为空 | `-32602` `… is not empty` |
| `path` 不是同一个环境里另一个工作区的文件夹 | `-32602` `… is the folder of the workspace …` |
| 经工作区所在环境的 `Box.Move` 搬过去：本机是 `os.Rename`，云沙箱是机器里的 `mv` | `-32000` |
| 把库里的根目录改成新位置 | 引擎把文件夹搬回原处，返回 `-32000`；搬回也失败时，服务端日志里的错误同时写明文件夹现在在哪、工作区还指着哪 |

搬家期间，这个工作区里的会话不能开始新的一轮，`turn/start` 返回 `-32016` `workspace <名称> is moving: …`。最后两行的错误不在错误码表里，客户端只收到 `-32000` `the request could not be completed`，详情只在服务端日志里，见[错误码](/zh/integrate/protocol#错误码)。

::: info 演进
`workspace/move` 是 v0.11.0 加入的（`6e15e70`）。在此之前根目录是工作区唯一改不了的列，用户在访达里挪了文件夹，所有会话就都指向一个不存在的路径。
:::

### workspace/archive

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `archived` | boolean | 必填，`true` 归档、`false` 取消归档；不传时 `-32602` `archived is required` |

结果是 `workspace`。归档后：

| 操作 | 结果 |
|---|---|
| `thread/start` 带这个 `workspaceId` | `-32014` `workspace Demo: the workspace is archived; restore it before starting new work` |
| 这个工作区里的会话 `turn/start`（子 agent 会话也一样） | `-32014` |
| 这个工作区里的定时任务到点 | 开不了一轮，这次到点作废，见[定时任务](/zh/integrate/protocol/cron) |
| 模型启动子 agent 时子会话的第一轮 | 不检查，照常运行 |
| 已有会话的读取、列表、搜索 | 不受影响 |

归档不要求工作区里的会话空闲。

### workspace/startHub

无参数。部署启用 hub 时创建或返回用户的中枢工作区，结果是 `workspace: WorkspaceRow`。部署未启用 hub 时返回 `-32021`。

### workspace/updatePermissions

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `approvalPolicy?` | `ApprovalPolicy` | |
| `permissions` | `PermissionRules` | |

整体替换工作区这一层的权限设置，结果是 `workspace`。设置先和部署默认层、用户层合并校验，不合法时 `-32602`，比如规则引用了一个还没连上的 MCP 服务器的工具：

```text
-32602 invalid permission settings: the permission settings of workspace "Demo": permission rule "broken__new_tool": the MCP server "broken" is not connected, so its tools cannot be checked now; add this rule once it is connected
```

字段的含义、各层怎样叠加、"总是允许"怎样写进这一层，见[权限](/zh/integrate/protocol/permissions)。

### workspace/updateInstructions

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `instructions` | string | 整段替换。去掉首尾空白后最多 20000 字符；空字符串表示清掉 |

结果是 `workspace`，发 `workspace/changed`。说明不为空时，进入这个工作区里每个会话、每个角色的系统提示词，标题是 `# WORKSPACE INSTRUCTIONS`，从下一次调模型起生效，见[系统提示词](/zh/engine/context#系统提示词)。说明越长，每次调模型占的上下文越多。已归档的工作区也能改。

| 情况 | 结果 |
|---|---|
| 超过 20000 字符 | `-32602` `invalid name: instructions must be at most 20000 characters` |

### workspace/updateProviders

| 参数 | 类型 | 说明 |
|---|---|---|
| `workspaceId` | string | |
| `enabled?` | string[] | 在这个工作区里打开的提供方。只对宿主列在 `host.Config.OptIn` 里、默认关着的提供方有用 |
| `disabled?` | string[] | 在这个工作区里关掉的提供方，整块去掉它的工具 |

整体替换，结果是 `workspace`，发 `workspace/changed`。两个列表都省略等于恢复默认：只有 `OptIn` 里的提供方关着。

运行时，在工作区这一层权限之后、会话这一层之前多一层"这个工作区的提供方"：关掉的是 `OptIn` 里没被 `enabled` 的，加上 `disabled` 里的，所以同一个名字两边都写时 `disabled` 生效。这一层对所有角色生效，从这一轮的下一步起用上；`tool/list` 列的注册表不受它影响。当前每个会话都有工作区，省略项目时同样使用 scratch 工作区的这一层。

| 情况 | 结果 |
|---|---|
| 某个名字不是这个用户工具表里的提供方（含他的 MCP 服务器名） | `-32602` `invalid permission settings: no tools come from a provider named "…"` |
| 取这个用户的工具清单失败 | `-32000` |

## 执行环境的方法

以下方法的写操作成功时都发 `environment/changed`。环境不存在或属于别的用户时返回 `-32004`。

### environment/list

| 参数 | 无 |
|---|---|
| 结果 | `data: EnvironmentRow[]`、`seq: number`、`providers: SandboxProviderRow[]` |

`data` 按 `createdAt` 排序，相同时按 `id`，第一行就是用户的第一个环境。`providers` 是部署提供的沙箱提供者，每个包含 `id` 和 `name`：`id` 是 `environment/add` 要传的 `provider`，`name` 是这种沙箱的名字；第一个环境的提供者排第一，其余按 `id` 排。提供者由宿主配置决定，连接期间不变，没有通知。

### environment/add

| 参数 | 类型 | 说明 |
|---|---|---|
| `name` | string | 去掉首尾空白后 1 到 120 字符，同一用户内不分大小写地唯一 |
| `provider` | string | 新环境是哪个提供者的沙箱，取 `environment/list` 的 `providers[].id` |
| `config?` | object | 给提供者的设置，比如模板、地区，由提供者检查；不传时用提供者的默认。本机提供者不收设置 |

结果是 `environment: EnvironmentRow`，`id` 是 UUID，发 `environment/changed`。这时只在库里记下一行，沙箱等第一次用到时才建。

| 情况 | 结果 |
|---|---|
| 名称为空白或超过 120 字符 | `-32602` `invalid name: an environment name must be 1 to 120 characters` |
| 和已有环境同名，不分大小写（试验里 `build BOX` 对 `Build box`） | `-32602` `invalid name: you already have an environment called "Build box"` |
| `provider` 不是部署提供的，包括没传 | `-32602` `invalid environment: the deployment offers no such sandbox: "cloud"` |
| 提供者不接受 `config`，比如给本机提供者传了设置 | `-32602` `invalid environment: sandbox: this machine takes no settings` |

### environment/rename

| 参数 | 类型 | 说明 |
|---|---|---|
| `environmentId` | string | |
| `name` | string | 去掉首尾空白后 1 到 120 字符 |

结果是 `environment`。和这个用户的另一个环境同名（不分大小写）时 `-32602`，比如把另一个环境改名成 `this computer`：`invalid name: you already have an environment called "This computer"`。第一个环境也可以改名。

### environment/delete

| 参数 | 类型 | 说明 |
|---|---|---|
| `environmentId` | string | |

结果是 `{}`。

| 情况 | 结果 |
|---|---|
| 不是第一个环境，没有会话选择它，也没有非 scratch 工作区仍绑定它 | 删除环境及其 scratch 工作区，发 `environment/changed`，其中 `environment` 为 `null`；然后由提供者清掉它的沙箱 |
| 用户的第一个环境 | `-32602` `environment <名字>: it is the first environment of the user, made with them, and stays` |
| 有会话选择这个环境（包括已归档和子 agent 会话），或有非 scratch 工作区仍绑定它（包括已归档的固定工作区，以及仍保存导入环境的 repository project） | `-32602` `environment <名字>: a conversation or a workspace is in the environment` |
| 环境已经删了，提供者清沙箱失败 | `-32000`，服务端日志里是 `the environment is deleted, but its sandbox may be left: …`；`environment/changed` 已经发出 |

删除环境前需要处理仍引用这个环境的会话和工作区。沙箱的清理由提供者负责。

::: info 演进
v0.12.1 的 `environment/add` 遇到同名环境时返回已有的那一行，`environment/delete` 返回删掉的那一行，`workspace/add` 对已有的工作区也发通知。`b9b330f` 把每个操作改成一次检查加一个事务，同名环境直接拒绝；`499f96f` 让通知只来自存储的变更流，没写库就没有通知，`environment/delete` 也改成返回 `{}`。之后 `environment/add` 的 `kind`（只能是 `machine`）换成了 `provider` 和 `config`，`environment/list` 多了 `providers`；以前本机环境（`kind` 为 `local`）删不掉，现在删不掉的是用户的第一个环境。
:::

## 工作区文件、Git 与终端

这些操作都在工作区实际所在的沙箱里执行。仓库项目可以在多个环境各有一份受管检出，所以参数除 `workspaceId` 外都接受可选的 `environmentId`；省略时按工作区导入目录或用户的第一个环境解析。路径都是相对工作区根目录、用 `/` 分隔，不能借符号链接越出根目录。

### 文件与文件夹

| 方法 | 参数 | 结果 |
|---|---|---|
| `workspace/listFiles` | `workspaceId`、`environmentId?`、`path?` | `data: FileEntryRow[]`；每项只有 `name` 和 `kind`（`file` / `folder`） |
| `workspace/readFile` | 同上 | `FilePreviewRow`：文本开头，或图片/PDF 的类型与大小；过长时 `truncated: true` |
| `workspace/statFile` | 同上 | `{kind?}`；不存在、越界或不是文件/文件夹时省略 |
| `environment/listFolders` | `environmentId?`、绝对 `path?` | 当前 `path`、可选 `parent` 和下一层 `folders`；省略路径从环境自己的文件夹开始 |
| `environment/makeFolder` | `environmentId?`、绝对 `parent`、`name` | `{path}` |

图片/PDF 等完整内容不塞进 JSON-RPC。用契约 `paths.workspaceFile` 的 `GET /workspaces/{workspace}/files/{path...}`，带和网关相同的认证头；仓库在非默认环境时加查询参数 `environmentId`。响应禁止缓存并带 `nosniff`。

### Git 改动

| 方法 | 作用 |
|---|---|
| `workspace/changes` | 返回是否是仓库、当前分支或 detached HEAD，以及每个文件的 `kind`、`staged`、增删行数。 |
| `workspace/diff` | 传一个 `path`；未跟踪文件另传 `untracked: true`。返回文本和是否截断。 |
| `workspace/stage` / `workspace/unstage` | 用 `paths: string[]` 暂存或取消暂存。 |
| `workspace/discard` | 传 `path` 和调用 `changes` 时得到的 `kind`：已跟踪内容恢复到 `HEAD`；新增或未跟踪文件从索引移除并送进该环境的废纸篓，可由用户恢复。 |
| `workspace/commit` | 传 `message`，返回提交 `hash` 和 `subject`。它只提交已经暂存的内容，不替调用方自动暂存。 |

这些方法以用户身份在该沙箱内操作 Git；没有仓库、路径或状态在读取后发生变化时会按当前状态失败。客户端做丢弃等破坏性操作前应自己确认，网关方法本身不弹审批框。

### 终端

`terminal/open` 接受 `workspaceId`、`environmentId?`、`cols`、`rows`，启动或找回这个用户在该工作区的登录 shell，返回 `terminalId`。`terminal/resize` 和 `terminal/close` 用这个 ID。

终端数据走 `paths.terminal` 的 WebSocket `/terminals/{terminal}`，认证方式与主网关相同。服务器先发已有的滚屏内容，之后用二进制消息发输出；客户端用文本或二进制消息写输入。单条输入最多 1 MiB。shell 退出时正常关闭，原因是 `exit <code>`；客户端读得太慢时用 1013 关闭，重新连接可从滚屏继续。仅断开 WebSocket 会让终端继续运行；显式调用 `terminal/close` 后，工作区立即不再被它占用。

## 通知

| 通知 | 载荷 | 何时发 |
|---|---|---|
| `workspace/changed` | `workspace: WorkspaceRow` | `workspace/add`（真的新建或取消归档时）、`rename`、`move`（真的搬了时）、`archive`、`linkRepository`、`startHub`、`updatePermissions`、`updateInstructions`、`updateProviders` 成功之后；`acceptAlways` 把规则写进工作区时也发，见[权限](/zh/integrate/protocol/permissions#总是允许) |
| `environment/changed` | `environmentId`、`environment: EnvironmentRow \| null` | `environment/add`、`rename`、`delete` 成功之后；`environment` 为 `null` 表示已删除 |

两种通知都来自存储的变更流，事务提交之后发给这个用户的每一条连接，载荷是写之后的整行，客户端按 `id` 整行替换。`workspace/changed` 没有"已删除"的形式，因为工作区不能删除。

## 类型

### WorkspaceRow

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | UUID |
| `name` | string | 1 到 120 字符，不能为空白 |
| `environmentId` | string | 导入目录所在的环境。仓库项目无导入目录时可以为空 |
| `rootPath` | string | 持久化的导入目录，可以为空。用 `workspace/resolve` 获得实际检出目录 |
| `githubUrl?` | string | 项目对应的 GitHub 仓库地址 |
| `movingTo?` | string | 导入目录正在搬迁时的目标路径 |
| `kind` | `WorkspaceKind` | `project`、`scratch` 或 `hub`，见[工作区的种类](#工作区的种类) |
| `instructions?` | string | 工作区说明，见 [workspace/updateInstructions](#workspace-updateinstructions)；为空时不出现 |
| `providers` | `WorkspaceProviders` | `{enabled?, disabled?}`，见 [workspace/updateProviders](#workspace-updateproviders)；总会出现，可以是 `{}` |
| `settings` | `PermissionSettings` | 工作区这一层的权限设置：`approvalPolicy?` 和 `permissions`，见[权限](/zh/integrate/protocol/permissions#permissionsettings) |
| `createdAt`、`updatedAt` | string | RFC 3339 UTC |
| `archivedAt?` | string \| null | 归档时间，不出现表示未归档。归档时取那一刻的 `updatedAt` |

### EnvironmentRow

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 格式不固定：新建的是 UUID；从旧版数据库导入的本机环境可能是 32 位十六进制。客户端不要假设 ID 的格式 |
| `name` | string | 1 到 120 字符，同一用户内不区分大小写地唯一。第一个环境默认叫它的提供者的名字，本机是 `This computer` |
| `provider` | string | 这个环境是哪个提供者的沙箱，`environment/list` 的 `providers[].id` 之一 |
| `config?` | object | 新建时给提供者的设置；没给时不出现 |
| `createdAt`、`updatedAt` | string | 精度不固定：导入的旧行可能只到毫秒，其余到纳秒 |

`EnvironmentRow` 不带地址或凭据。提供者为了找回沙箱留下的状态（比如云沙箱的 ID）存在库里，不出现在这一行里。

::: info 演进
ID 和时间精度不一，是因为升级到 v0.12.0 时 migration 0007 在 SQL 里给已有用户各补了一个本机环境：ID 用 `lower(hex(randomblob(16)))`，时间用 `strftime` 写到毫秒。v0.16.1 到 v0.17.1 在第一次打开旧数据时把这些行原样导入新库（`58d2b37`）。v0.17.2 删掉了导入（`d43d78b`），已经导入的行留在库里。
:::

### SandboxProviderRow

`id` 和 `name` 标识提供者。`providers` 列出当前可用的提供者。管理员可以收到 `endpoint` 地址、`tokenConfigured` 状态，以及提供者声明的 Sandbox 基目录 `rootPath`。响应里没有 token 值。

### WorkspaceKind 和 WorkspaceProviders

`WorkspaceKind` 是返回行里的字符串枚举 `project`、`scratch`、`hub`；当前 `workspace/add` 没有 `kind` 参数，它只登记 GitHub repository project。`WorkspaceProviders` 是 `{enabled?: string[], disabled?: string[]}`，空列表不发。

### 参数类型

`WorkspaceAddParams`、`WorkspaceRenameParams`、`WorkspaceMoveParams`、`WorkspaceArchiveParams`、`WorkspaceLinkRepositoryParams`、`WorkspaceIDParams`、`WorkspacePermissionsParams`、`WorkspaceInstructionsParams`、`WorkspaceProvidersParams`（`workspaceId` 加内嵌的 `WorkspaceProviders`）、`EnvironmentAddParams`、`EnvironmentRenameParams`、`EnvironmentDeleteParams` 的字段就是上面各方法的参数表；文件、Git、终端类型见[协议类型索引](/zh/integrate/protocol-types#工作区与执行环境)。结果类型 `WorkspaceListResult`、`WorkspaceResult`、`EnvironmentResult` 只是包了一层 `data` 或 `workspace`、`environment`，`EnvironmentListResult` 另有 `providers`。通知类型是 `WorkspaceChangedNotification` 和 `EnvironmentChangedNotification`。

## 错误与边界

| 错误码 | 本模块里的触发条件 |
|---|---|
| `-32602` | 缺必填参数；路径无效、不为空、在工作区里面或已是别的工作区；名称不合法或重名；环境的 `provider` 不是部署提供的或 `config` 被提供者拒绝；会话为 scratch、hub 或旧固定目录 project 指定了不同环境；说明超长；提供方名字不存在；删第一个环境或在用的环境；权限设置不合法 |
| `-32004` | 工作区或环境不存在，或属于别的用户（ID 为空也是这样）；`thread/start` 的 `workspaceId`、`environmentId` 也一样 |
| `-32014` | 在已归档的工作区里开会话或开始新的一轮 |
| `-32016` | `workspace/move` 时工作区里有会话不空闲，或另一次搬家在进行；搬家期间在这个工作区里开始新的一轮 |
| `-32000` | 环境的沙箱打不开、`Box.Move` 失败、搬家后改库失败；删环境后提供者清沙箱失败；`updateProviders` 取工具清单失败；文件、Git 或终端操作的底层沙箱调用失败 |

边界：

- **项目路径按会话的环境解析。** 受管检出放在环境根目录下的 `repositories/<owner>/<repo>`。存在同仓库的有效检出时直接使用。
- **"同一个文件夹"由 Box 判断。** 本机按文件身份判断，经过链接到达的同一个文件夹算一个；云沙箱只比较路径字符串。
- **新建环境时不建沙箱。** `environment/add` 只查提供者和设置，沙箱第一次用到时才建；那时建不出来，用到它的调用才失败：命令和文件调用的错误前缀是 `workspace: the environment of the conversation:`，带命令工具的一轮以 `run: the environment of the conversation: ...` 失败，见[云沙箱](/zh/integrate/extend#云沙箱)。
- **删环境不一定删干净。** 行先删，沙箱后清；清失败时客户端收到 `-32000`，沙箱可能留在提供者那里。

## 代码位置

| 路径 | 职责 |
|---|---|
| `gateway/owned.go` | 工作区与环境元数据的方法，`archived` 必填的检查 |
| `gateway/workspacefiles.go`、`gateway/terminals.go` | 文件、Git、文件夹选择、终端方法和附加 HTTP/WebSocket 路径 |
| `gateway/server.go` | 把变更流里的事件转成 `workspace/changed`、`environment/changed` |
| `gateway/protocol.go` | 参数和结果类型、方法表 |
| `gateway/wire.go` | `WorkspaceRow`、`EnvironmentRow` |
| `app/owned.go`、`app/files.go`、`app/changes.go`、`app/terminals.go` | 元数据、文件预览、Git 改动和终端的应用层校验 |
| `app/settings.go` | `UpdateWorkspacePermissions` |
| `app/threads.go` | `StartThread` 选工作区和环境，为仓库项目选择环境 |
| `app/turns.go` | `usableWorkspace`：归档和搬家中的工作区不能开始新的一轮 |
| `account/account.go` | `Workspace`、`WorkspaceKind`、`Providers`、`Instructions`（20000 字符上限）、`Layers`（提供方那一层）、`Environment`、名称规则 |
| `app/app.go` | `ErrNoHub`、`ErrEnvironmentInUse`、`ErrFirstEnvironment`、`ErrInvalidEnvironment` |
| `environment/environment.go` | 可选的提供者、`Check`、删环境后的 `Remove` |
| `store/sqlite/owned.go` | `workspaces`、`environments` 两张表的读写和排序、`WorkspaceBusy`、`EnvironmentInUse` |
| `store/sqlite/migrations/0023_environment_sandboxes.sql` | 环境的 `provider`、`config`、`state`，工作区的 `environment_id`，旧 `machine` 环境的清理 |
