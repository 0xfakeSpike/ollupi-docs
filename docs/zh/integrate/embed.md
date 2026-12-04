# 把引擎嵌进服务

Ollupi 可以作为 Go 库嵌入服务，模块路径是 `github.com/0xfakeSpike/ollupi`。调用 `host.New` 可以自定义模型接入、工具和执行环境。普通的独立部署可以用 `ollupi serve`。下面的示例用 `server.New` 装配网关并管理监听和退出。

本页给要把引擎嵌进自己服务的后端工程师：一个能跑起来的最小宿主，和上线前要处理的几件事。分层与装配见[引擎架构](/zh/engine/architecture)，槽位（slot）调度与一轮（turn）怎样运行见[执行模型](/zh/engine/execution)。

```sh
go get github.com/0xfakeSpike/ollupi@v0.35.18
```

引擎要用 SQLite 的 FTS5，构建和测试都要带 `-tags sqlite_fts5`（或设 `GOFLAGS=-tags=sqlite_fts5`）；不带时 `store/sqlite/fts5.go` 让编译直接失败。

## 宿主负责什么

`host.New` 按下面的顺序装配，任何一步失败都返回错误：

```mermaid
flowchart TD
  A["校验 Name 和 Permissions"] --> B["打开 SQLite<br/>读取模型目录并迁移数据库"]
  B --> S["environment.New(Sandboxes, Sandbox)<br/>workspace.New(Commands)"]
  S --> C["blob.Dir(Home/attachments)<br/>cron.NewCalendar(Location)"]
  C --> D["内置工具 + Config.Tools<br/>mcp.NewUsers：每个用户一个注册表"]
  D --> E["app.New、run.New<br/>schedule.New(Slots, UserSlots, RunLimit)"]
  E --> F["后台任务、用量和记忆提炼"]
  F --> G["gateway.NewServer（Gateway 非 nil 时）"]
```

返回的 `*host.Host` 有三个方法要宿主调：

| 调用 | 做什么 | 什么时候返回 |
|---|---|---|
| `h.Run(ctx)` | 运行会话和任务调度、定时任务、用量统计、记忆提炼和设备调用过期处理 | 上下文取消时正常退出。后台组件出错时返回该错误 |
| `h.Gateway.Serve(ctx, ln)` | 在 `ln` 上服务 WebSocket 客户端；`Config.Gateway` 为 nil 时 `h.Gateway` 也是 nil | ctx 结束后最多等 5 秒关掉连接，返回 nil；监听出错时返回错误 |
| `h.Close()` | 关掉每个用户的 MCP 服务器、所有打开的执行环境的 Box 和库 | 立即 |

除了 `Gateway`，`Host` 还导出三个字段：`Store`（`store.Store`，它的 `Feed()` 是所有变化的通知源）、`App`（`*app.App`，客户端能做的每件事都是它的一个方法）、`Users`（`*mcp.Users`，每个用户的工具注册表）。不开网关的宿主直接调 `App` 的方法、订阅 `Store.Feed()`，`bench` 就是这样驱动引擎的。

宿主自己要做的：

| 事情 | 怎么做 |
|---|---|
| 模型客户端 | 用 `h.App.SetCatalog` 设置部署的模型目录。可提供 `host.Config.Dial` 或 `ClientFor` 自定义客户端 |
| 工具 | `host.New` 注册内置工具，包括命令、文件、网页、提问、子 agent、技能和定时任务。自定义工具放进 `Tools` |
| 沙箱 | `Sandboxes` 指定提供者，`Sandbox` 选择默认提供者。环境通过 Mac runner、Cloudflare bridge 或自定义 `sandbox.Provider` 运行。命令超时和黑名单由 `Commands` 配置。 |
| 进程 | 信号、监听地址、`Run` 与 `Serve` 一起跑、退出时 `Close` |
| 分片 | 多进程部署时由 `shard.Member` 包住 `Run` 和 `Serve`，见[多用户与分片部署](/zh/integrate/deploy) |

`host.Config` 的全部字段见 [Config 参考](/zh/integrate/config)。

::: info 演进
v0.16.0 之前，宿主自己 `repo.Open` 打开库，填 `agent.Config`（v0.14.0 起是 `service.Config`），调 `agent.New`、`Start`、`Wait`，再用 `OnEvent` 把事件转给 `gateway.Server.Deliver`。`9fa9186` 加入 `host` 包，把这些装配收进 `host.New`；`499f96f` 让网关只从库的 feed 得知变化，`OnEvent` 和 `Deliver` 随之消失。分片租约也不再是引擎的配置（`Lease`、`OnLeaseLost`），移到了 `shard` 包（`68a4035`）。
:::

## 最小宿主程序

下面的最小服务通过 Cloudflare Sandbox 运行命令和文件工具。模型名和 limits 是示例，部署时根据实际连接修改，并通过配置提供数据目录、监听地址和令牌。

```go
package main

import (
	"context"
	"log"
	"net"
	"os"
	"os/signal"
	"syscall"

	"github.com/0xfakeSpike/ollupi/account"
	"github.com/0xfakeSpike/ollupi/pkg/llm"
	"github.com/0xfakeSpike/ollupi/pkg/sandbox"
	"github.com/0xfakeSpike/ollupi/sandbox/cloudflare"
	"github.com/0xfakeSpike/ollupi/server"
	"golang.org/x/sync/errgroup"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	bridge, err := cloudflare.New(cloudflare.Config{
		BaseURL: os.Getenv("SANDBOX_API_URL"),
		APIKey:  os.Getenv("SANDBOX_API_KEY"),
	})
	if err != nil {
		return err
	}
	h, err := server.New(ctx, server.Config{
		Home:           "/srv/ollupi",
		Name:           "support",
		Token:          os.Getenv("OLLUPI_GATEWAY_TOKEN"),
		OperatorToken:  os.Getenv("OLLUPI_OPERATOR_TOKEN"),
		First:          server.Profile{ID: "admin", Name: "Admin"},
		Sandboxes:      map[string]sandbox.Provider{"cloudflare": bridge},
		AllowedHosts:   []string{"agent.example.com"},
		AllowedOrigins: []string{"app.example.com"},
	})
	if err != nil {
		return err
	}
	defer h.Close()
	if err := h.App.SetCatalog(ctx, []account.ModelProvider{{
		ID: "openai", API: account.OpenAI, APIKey: os.Getenv("OPENAI_API_KEY"),
		Models: []account.ProviderModel{{
			Name: "gpt-5.2", Calls: 4, Limits: llm.Limits{Context: 400_000, Output: 128_000},
		}},
	}}); err != nil {
		return err
	}

	ln, err := net.Listen("tcp", "127.0.0.1:8787")
	if err != nil {
		return err
	}
	g, ctx := errgroup.WithContext(ctx)
	g.Go(func() error { return h.Run(ctx) })
	g.Go(func() error { return h.Gateway.Serve(ctx, ln) })
	return g.Wait()
}
```

几个要注意的点：

- **`Home` 是目录，用绝对路径。** 用户/运行库在 `<Home>/data/store.sqlite`，模型 provider、limits 与 API key 在私有的 `<Home>/data/deployment.sqlite`，附件在 `<Home>/attachments`；独立 launcher 还把保存的 Cloudflare/Mac endpoint 放进部署库。store 用一条串行 writer 加四条只读连接；两组连接都 attach 部署库。部署库必须是普通文件且权限不宽于 `0600`。
- **`Run` 和 `Serve` 用同一个 ctx 一起跑。** 收到 SIGTERM 时两者一起停：网关关掉连接，调度器取消正在跑的轮次并等它们的 goroutine 退出，被取消的轮次原样留在库里，下次启动接着跑。`Close` 放在它们都返回之后，见[运维](/zh/integrate/operations#关闭、备份与升级)。
- **网关只认允许的 Host 和 Origin。** 默认只接受 `Host` 为 `localhost`、`127.0.0.1`、`::1` 的请求；经反向代理或用域名访问时，把对外域名写进 `AllowedHosts`，否则一律 403 `host not allowed`。浏览器客户端的来源写进 `AllowedOrigins`，写法是 `coder/websocket` 的 Origin 模式（`app.example.com`、`*.example.com`，或带协议的 `app://support`）。
- **网关令牌关联身份。** 用 `<operator-token>.admin` 连接新部署的管理员身份。自定义认证使用 `gateway.Options.Authenticate`。
- **`Serve` 自己建 `http.Server`**（`ReadHeaderTimeout` 5 秒、`IdleTimeout` 2 分钟），挂在 `GET /`。`gateway.Server` 也实现了 `http.Handler`，可以装进自己的服务器，但路径不能加前缀。`GET /healthz` 不要令牌，回 200。
- **命令、文件和网页工具不用自己加。** `host.New` 自己注册 `workspace` 和 `web` 两个 provider，它们都在会话所在环境的 Box 里干活；再往 `Tools` 里放一份，第一轮就失败：`tool registry: provider "web" twice`。
- **命令和文件使用 Cloudflare bridge。** 这里的嵌入示例自行从 `SANDBOX_API_URL` 和 `SANDBOX_API_KEY` 读取凭据，再传给提供者。独立运行 `ollupi serve` 时，Cloudflare 连接来自数据目录的 `data/deployment.sqlite`。每个环境由提供者独立打开。
- **`llm.NewGemini` 返回 `(*Gemini, error)`**，没有 API key 时报错；`NewOpenAI` 和 `NewAnthropic` 不返回错误。

## 上线之前

跑通最小宿主之后，上线前还要看这几页：

- [多用户与分片部署](/zh/integrate/deploy)：分片进程、目录库、路由器和接管。
- [容量规划与限流](/zh/integrate/capacity)：槽位和模型并发怎么设。
- [运维](/zh/integrate/operations)：关闭顺序、备份、升级、怎样观察。
- [扩展点](/zh/integrate/extend)：每用户的模型密钥、自己的工具、云沙箱、附件存储、认证。
- [Config 参考](/zh/integrate/config)：`host.Config`、`gateway.Options`、`shard.Member` 的全部字段。

## 启动校验与常见错误

嵌入时，`host.New` 会校验配置并打开数据目录。初始化失败时会把错误返回给宿主。

| 报错开头 | 什么时候出现 |
|---|---|
| `host: a name is required` | `Name` 为空 |
| `host: environment: the deployment offers no sandbox` | `Sandboxes` 为空 |
| `host: environment: the first environment is a sandbox of "x", which is not offered` | `Sandbox` 不是 `Sandboxes` 的键 |
| `host: workspace: max_command_timeout_sec must be ...` | `Commands.MaxCommandTimeoutSec` 为负，或小于 `CommandTimeoutSec` |
| `host: the permissions: ...` | `Permissions` 的审批策略不是 `untrusted`、`on-request`、`never` 之一，或某条规则写不对，如 `permissions.ask: permission rule "": expected Tool or Tool(specifier)` |
| `storage: open ...` | `Home` 建不了目录、打不开，或是相对路径 |
| `store: <路径>: the database is at schema version N, from a newer version of this program; this one knows up to M` | 用旧二进制打开了新版本升级过的库，见[运维](/zh/integrate/operations#关闭、备份与升级) |
| `gateway: Authenticate is required: ...` | 直接使用 `gateway.Options` 时没有提供 `Authenticate`；`server.New` 会从 profile token 配好它 |
| `gateway: wshub: ...` | `Gateway.Connections` 只填了一部分，有字段为 0 或不合法 |

上线前可以用临时数据目录、同样的 Provider 和模型目录跑一轮，检查事件流是否返回成功结束。引擎仓库有可运行示例，涵盖目录注册、会话启动和通过 `h.Store.Feed()` 等待结果。[Go quickstart](https://github.com/0xfakeSpike/ollupi/tree/v0.35.18/examples/quickstart)

## 代码位置

| 路径 | 职责 |
|---|---|
| `host/host.go` | `Config`、`New`、`Run`、`Close`、默认值（32 个槽位、4 小时） |
| `host/models.go` | 模型目录、凭据和客户端选择 |
| `pkg/sandbox/contract.go`、`environment/environment.go` | 提供者接口、环境状态及默认提供者校验 |
| `store/sqlite/sqlite.go`、`pkg/sqlitedb/` | 库的位置、DSN、迁移、版本检查 |
| `store/sqlite/fts5.go` | 不带 `sqlite_fts5` 时让编译失败 |
| `gateway/serve.go` | `Options`、`NewServer`、`Serve`、默认连接参数 |
| `gateway/auth.go`、`gateway/server.go` | Host 与令牌的校验、`/healthz`、第一次连接时 `EnsureUser` |
| `pkg/llm/openai.go`、`anthropic.go`、`gemini.go` | 三个模型客户端的构造 |
| `bench/main.go`、`eval/main.go` | 引擎仓库里的两个宿主 |
