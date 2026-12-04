# Config 参考

这一页以 `v0.35.14` 为准，列出嵌入方直接填写的 `host.Config`、`gateway.Options` 与部署模型目录。最小程序见[把引擎嵌进服务](/zh/integrate/embed)。

## host.Config

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `Home` | `string` | 无 | 数据目录。用户与运行状态在 `data/store.sqlite`，部署目录在 `data/deployment.sqlite`，附件在 `attachments/` |
| `Name` | `string` | 必填 | 部署和 MCP 客户端名；空值让 `host.New` 失败 |
| `Prompt` | `string` | 内置主提示词 | 替换主 agent 系统提示词开头；角色规则仍由引擎追加 |
| `Dial` | `host.Dial` | 按 provider 的 `API` 创建内置客户端 | 每个部署模型创建客户端。用于代理、测试客户端或自定义传输 |
| `ClientFor` | `func(user, connection string) (llm.Client, error)` | nil | 可按用户替换请求实际使用的客户端；可选模型和窗口上限仍来自部署目录 |
| `Tools` | `[]kit.Provider` | nil | 部署自定义 provider。`workspace`、`web`、`skills` 等内置 provider 不要重复注册 |
| `Hub` | `bool` | false | 是否注册 `hub` provider |
| `OptIn` | `[]string` | nil | 默认关闭、可由用户或工作区启用的 provider |
| `Allowlist` | `[]string` | nil | 非 nil 时仅这些工具对模型可见；空切片表示没有工具 |
| `Permissions` | `policy.Settings` | `on-request` | 部署权限层 |
| `Sandboxes` | `map[string]sandbox.Provider` | 必填 | 可创建执行环境的 provider。引擎没有内置本机 sandbox |
| `Sandbox` | `string` | 必填 | 新用户第一个环境所用的 provider ID，必须存在于 `Sandboxes` |
| `Commands` | `workspace.Config` | 见下文 | 跨环境共用的命令超时与黑名单；网络、读写与全权能力由 provider 的 `Box` 决定 |
| `Slots` | `int` | 32 | 同时运行的会话轮次数 |
| `UserSlots` | `int` | `Slots` | 单用户可占的轮次槽位 |
| `RunLimit` | `time.Duration` | 4 小时 | 一次轮次运行占槽位的最长时间 |
| `TaskSlots` | `int` | 32 | 后台工具任务的总槽位 |
| `UserTaskSlots` | `int` | 4 | 单用户后台任务槽位 |
| `TaskLimit` | `time.Duration` | 1 小时 | 一个后台任务的最长运行时间 |
| `Location` | `*time.Location` | `time.Local` | cron 时区 |
| `Gateway` | `*gateway.Options` | nil | 非 nil 时创建网关 |

`Commands` 的零值默认：`CommandTimeoutSec = 30`，`MaxCommandTimeoutSec = max(600, CommandTimeoutSec)`，`CommandBlacklist` 为空。

`host.Config` 已没有 `Models`、`Connections`、`Memory`、`SkillsDir`。模型来自持久化部署目录；学习模型由用户的 `LearnModel` 选择；技能是每用户存入 SQLite 的 package，`skills` provider 总会注册。

独立的 `ollupi serve` 还在 `data/deployment.sqlite` 的 `sandbox_endpoints` 表保存 Cloudflare/Mac endpoint，启动时据此装配 provider map。这个表是 launcher 的部署配置；自行嵌入 `host` 时仍要构造 `host.Config.Sandboxes`，引擎不会从表中自动补 provider。

## 部署模型目录

模型目录保存在 `<Home>/data/deployment.sqlite`。它通过 `App.Catalog` / `App.SetCatalog` 或 operator 的 `catalog/read` / `catalog/set` 管理，并通过 feed 热更新到 `host`。`host.New` 允许空目录；目录为空时没有新轮次可选的模型。

`account.ModelProvider`：

| 字段 | 说明 |
|---|---|
| `ID` | provider ID，不能包含 `/` |
| `API` | `openai`、`anthropic` 或 `gemini` |
| `BaseURL` | 空时使用相应服务商默认地址 |
| `APIKey` | 明文保存在私有的 `deployment.sqlite` 中 |
| `Models` | 按显示与默认顺序排列的 `[]account.ProviderModel` |

`account.ProviderModel`：

| 字段 | 说明 |
|---|---|
| `Name` | 发给服务商的模型名 |
| `Calls` | 此模型同时在途的调用数；0 使用客户端默认 4 |
| `Thinking` | 可选思考开关 |
| `Images` | 是否接受图片 |
| `Limits` | `llm.Limits{Context, Output, MaxInput}`，必须通过 `Check` |

一轮选择的 connection 是 `<provider-id>/<model-name>`。用户 `Settings.Model` 是新会话的首选模型；不可用时回退到目录里的第一个模型。`Settings.LearnModel` 独立选择记忆学习模型；为空或已不可用时不发学习请求。已经排队的轮次若对应模型后来被移除，运行时失败并要求为新轮次另选模型。

`Dial` 接收完整 provider 和单个 model；默认按 `API` 创建 `llm.NewOpenAI`、`NewAnthropic` 或 `NewGemini`。`ClientFor` 只替换某个用户请求走的客户端，不替换目录里的能力与 limits。

## gateway.Options

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `Authenticate` | `auth.Authenticate` | 必填 | `func(ctx, token) (auth.Identity, error)`；身份含 `User` 和 `Operator`。未知令牌返回 `auth.ErrUnknownToken` |
| `Welcome` | `func(ctx, user string) error` | nil | operator 新建用户后填充 starter data，例如技能 |
| `AllowedHosts` | `[]string` | loopback | 额外允许的 HTTP Host |
| `AllowedOrigins` | `[]string` | loopback | 额外允许的 WebSocket/HTTP Origin 模式 |
| `Connections` | `wshub.Options` | `gateway.DefaultConnections` | 每用户连接、准入、心跳和最长寿命 |
| `Admit` | `func(ctx, user string) error` | nil | 分片部署中确认该用户由当前进程服务 |
| `Devices` | `*device.Registry` | nil | 保存在线设备及它们声明的客户端工具；`host.New` 会接入自己的 registry |

`gateway.Options` 没有 `Token` 字段。需要简单 token/profile 认证时可使用 `server.New`，或给 `Authenticate` 传 `auth.Profiles`。浏览器把 token 放在 `ollupi.token` 子协议后；非浏览器也可用 `Authorization: Bearer <token>`。

`gateway.DefaultConnections`：

| 字段 | 默认 |
|---|---|
| `PerKey` | 4 |
| `Rate` / `Burst` | 每秒 200 / 400 |
| `RetryWithin` | 5 秒 |
| `PingEvery` / `PongWithin` | 30 秒 / 15 秒 |
| `MaxAge` | 20 小时，实际在 3/4 到完整时长之间随机 |

整个 `Connections` 为零值时换成默认；只填一部分不会补齐其余字段，`wshub.New` 会拒绝不合法的值。

## 调度默认值

`host.New` 创建两个 `schedule.Scheduler`：

| 调度器 | 总槽位 | 单用户槽位 | 时限 |
|---|---:|---:|---:|
| 会话轮次 | `Slots = 32` | `UserSlots = Slots` | `RunLimit = 4h` |
| 后台任务 | `TaskSlots = 32` | `UserTaskSlots = 4` | `TaskLimit = 1h` |

这些字段只有零值会被默认值替换。负值不会自动修正，应在部署配置层拒绝。

## shard.Member

多进程部署继续由 `shard.Member` 管理目录库、分片 ID、地址、是否接收新用户、TTL 和负载函数。`Member.Run` 在启动 `Host.Run` / `Gateway.Serve` 前取得租约并对 store 设置 epoch 围栏；`host.Config` 本身不含租约字段。见[多用户与分片部署](/zh/integrate/deploy)。

## 代码位置

| 路径 | 职责 |
|---|---|
| `host/host.go` | 当前 `Config`、默认值与装配 |
| `host/models.go`、`account/models.go` | 部署目录、`Dial`、`ClientFor`、模型选择契约 |
| `store/sqlite/deployment.go`、`catalog.go` | `deployment.sqlite`、provider/model 表与 revision |
| `pkg/sandbox/contract.go`、`environment/environment.go` | provider/box 契约与环境 |
| `gateway/serve.go`、`auth/auth.go` | `Options`、认证身份、HTTP 与 WebSocket 入口 |
| `schedule/schedule.go` | 两个调度器 |
| `shard/shard.go` | 分片成员与租约 |
