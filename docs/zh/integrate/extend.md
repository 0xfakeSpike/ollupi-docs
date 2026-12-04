# 扩展点

Ollupi 有两层装配入口：标准网关、身份 token 和 store 都合适时用 `server.Config`；需要由自己的 Go 进程控制模型、工具、沙箱或网关时用更底层的 `host.Config`。本页接口和字段于 2026-12-04 按引擎 `v0.35.14` 核对；代码块只展示当前接口形状，不假装是一份完整部署程序。

| 扩展点 | 当前契约 | 不扩展时 |
|---|---|---|
| 模型传输 | `host.Config.Dial`（`host.Dial`） | 按目录行里的 API 类型使用 OpenAI 兼容、Anthropic 或 Gemini 客户端 |
| 每用户模型账号 | `host.Config.ClientFor(user, connection)` | 每个目录模型使用一个跨用户共享、带并发限额的客户端 |
| 自定义工具 | `host.Config.Tools []kit.Provider` 或 `server.Config.Tools` | 引擎内置工具 + 用户 MCP + 已连接设备的工具 |
| 执行后端 | `host.Config.Sandboxes map[string]sandbox.Provider`，用 `Sandbox` 选默认项 | 独立服务端装配内置 Mac runner 与 Cloudflare provider |
| 网关身份与接纳 | `gateway.Options.Authenticate`、`Admit`、允许的 Host/Origin 和连接选项 | `server.New` 使用 gateway/operator profile token |
| 初始身份与技能 | `server.Config.First`、`StarterSkills` | `ollupi serve` 新库创建 `admin`，初始技能可不配 |

旧版本曾把附件存储和分片目录库当作宿主扩展示例。当前 `host.New` 固定使用 `<Home>/attachments`，模型目录存在 store 里并通过 operator 协议管理；它们都不再是 `host.Config` 字段。历史文档里的 `Connections`、`Models`、`app.Attachments` 和把 `catalog.Catalog` 交给 `host.Config` 的代码，不适用于当前版本。

## 模型

`host.Dial` 接收 store 里的 `account.ModelProvider` 与 `account.ProviderModel`，返回 `llm.Client`：

```go
type Dial func(
    provider account.ModelProvider,
    model account.ProviderModel,
) (llm.Client, error)
```

`Dial` 为 nil 时，引擎按 provider 的 API 类型选择内置客户端。返回的客户端必须能并发使用，并按模型目录声明的 calls 和 limits 限制请求。目录变化时，没变的客户端继续复用；变化的模型重新 dial，已经在途的调用在旧客户端上结束。

`ClientFor` 是每用户覆盖层。一次模型调用开始时，它收到用户 ID 和 connection ID。应当为这个用户返回稳定、缓存的客户端；如果每次都新建，也会每次新建一份并发信号量，原本的并发上限就失效。提示词窗口仍按部署目录的 limits 计算，所以用户客户端必须和目录声明一致。

模型目录是部署级数据，不在 `host.Config` 里手抄。operator 连接用 `catalog/set` 整份替换；普通用户只能从部署提供的模型里选择默认模型和学习模型。

## 工具 provider

当前工具接口是：

```go
type Provider interface {
    Name() (id string, description string)
    Tools(context.Context) ([]kit.Spec, error)
    Invoke(context.Context, tool.Call) (kit.Result, error)
}
```

provider ID 必须非空且稳定；一个用户的注册表里工具名全局唯一。`tool.Call.Caller` 带用户、会话、工作区、执行环境、root、角色和 item；工具访问外部系统时，按这些字段隔离数据是 provider 自己的责任。

`kit.Spec` 里几项会改变运行方式：

- `Annotations` 给默认审批判断提供只读、破坏性、幂等和开放网络提示，但不能绕过权限层；
- `Content` 把文件、域名等目标交给策略检查；
- `Prepare` 在审批前冻结执行内容，批准后从 `tool.Call.Prepared` 取回同一份；
- `Background` 声明调用不能、可以或必须进入独立工具池；
- `Client` 表示设备工具，引擎把等待写进会话日志，由连接的设备交回结果，不会在服务端调用 `Invoke`。

`Tools` 的列表会缓存，应当稳定；provider 有自己要关闭的连接或资源时，由宿主在退出时关闭。引擎会截断过大的 JSON 输出和错误，并把 provider panic 变成这次工具调用的失败，不让整个进程跟着崩。

## Sandbox provider

每个用户执行环境都是某个 provider 的一个沙箱。当前接口是：

```go
type Provider interface {
    Name() string
    Check(config json.RawMessage) error
    Open(context.Context, sandbox.Env) (sandbox.Box, error)
    Remove(context.Context, sandbox.Env) error
}
```

- `Check` 在 `environment/add` 时验证用户给的配置；
- 第一次 `Open` 时创建沙箱，并在交出 Box 之前调用 `env.Keep` 保存恢复状态；以后的 `Open` 用 `env.State` 找回同一个沙箱；
- `Remove` 在环境行已经删除后清理沙箱，因此“已经不存在”必须算成功；
- Box 要实现命令、流、文件、文件夹、回收站、终端、路径边界、网络 transport、是否强制限制和能否全权等完整契约。

普通远程机器可以实现 `sandbox.Machine`，再用：

```go
box := sandbox.Remote(machine, roots, summary)
```

这个适配器补上路径检查、公网 HTTP transport、移动/回收站/文件夹等通用行为，并且有意拒绝 full access。若 provider 的外层边界不同，可以显式包一层重写语义；当前 Cloudflare provider 就允许 Box 层的 full access，但命令仍在 Cloudflare 容器里。

现在不必为了“能远程执行”再写一套 provider：引擎已经有以下实现。

- `sandbox/macrunner` 的固定任务模式：连接独立 Mac runner，只运行预配置、无参数的 job 并读取固定 root；
- `sandbox/macrunner` 的受管工作区模式：每个环境有完整文件、命令、流和终端，还可让 runner 管理 GitHub checkout；
- `sandbox/cloudflare`：每个环境新建或恢复一个 Cloudflare sandbox，默认 root 是 `/workspace`。

Mac 服务本身在独立的 `ollupi-sandbox-macos` 仓库。只有这些生命周期、root 或隔离语义不满足部署时，才需要写自定义 provider。

## 认证与服务端装配

`gateway.Options.Authenticate` 必填，签名是：

```go
type Authenticate func(
    ctx context.Context,
    token string,
) (auth.Identity, error)
```

`auth.Identity` 给出稳定、非空的 `User`，以及连接是否也是部署 operator。token 无效时返回 `auth.ErrUnknownToken`；认证依赖暂时不可用时返回其他错误，网关据此让客户端稍后重试。外部系统后来撤销 token，不会自动踢掉已经建立的连接，需要宿主另做连接撤销或等待连接寿命结束。

`server.New` 是 Desktop 本地引擎和 `ollupi serve` 共用的高层装配。它把 profile token 认证、初始 profile、工具、sandbox provider 和标准网关装进同一个 host。自定义部署可以直接配置 `server.Config`，也可以自己组合 `host.New` 与 `gateway.NewServer`。

## Provider 与现有部署配置的边界

扩展接口解决“实现一个新后端”，部署配置解决“连接现有后端”，不要混在一起：

- 独立 `ollupi serve` 把 sandbox endpoint、root 和 token 放在 `<home>/data/deployment.sqlite`；
- Mac endpoint 环境变量存在时覆盖数据库里的同一连接，`OLLUPI_MAC_SANDBOX_EPHEMERAL=1` 只让它本次生效；
- `--cloudflare-root` 只覆盖已保存 Cloudflare endpoint 的 root；
- token 在数据库中是明文，安全边界是 0700 数据目录、0600 数据库文件、TLS 与主机访问控制；
- engine Linux 镜像只运行服务端，不把容器自身当成 agent 沙箱，仍需配置 Mac、Cloudflare 或自定义 provider。

## 代码位置

| 路径 | 当前职责 |
|---|---|
| `host/host.go`、`host/models.go` | `host.Config`、Dial、每用户客户端与运行时装配 |
| `server/server.go` | 标准服务端装配与 profile token 认证 |
| `tool/kit/kit.go`、`tool/tool.go` | provider、spec、caller、冻结计划与结果 |
| `pkg/sandbox/contract.go`、`pkg/sandbox/remote.go` | Provider、Box、Env、Machine 与远程适配器 |
| `sandbox/macrunner`、`sandbox/cloudflare` | 当前内置外部 provider |
| `gateway/serve.go`、`auth/auth.go` | 网关选项与认证契约 |
