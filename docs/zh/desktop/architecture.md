# 桌面端架构

Desktop 是 Ollupi 服务器的 macOS 客户端。本机模式下，它额外托管两个随包的独立可执行文件；远程模式下，服务器和 Sandbox 由远端部署负责。当前架构里没有 `sidecar/`、`ollupid` 或浏览器 HTTP 转发层。

## 进程与职责

| 部分 | 本机模式 | 远程模式 |
| --- | --- | --- |
| Electron 主进程 | 窗口、原生 IPC、内置浏览器、通知、更新、presence 采样、服务器列表，并启动本机两个子进程 | 同样负责设备能力，但不启动远端服务 |
| Renderer | 直接连接 Ollupi WebSocket 网关，把服务端状态镜像到 Zustand domain | 相同 |
| Ollupi | 随包的 `ollupi serve`，默认 `127.0.0.1:59188` | 运行在所选服务器上 |
| Sandbox | 随包的 `ollupi-sandbox-macos`，默认 `127.0.0.1:59191` | 部署配置的 Mac runner 或 Cloudflare provider |

```mermaid
flowchart LR
  R[Renderer] -->|WebSocket JSON-RPC| O[Ollupi]
  R -->|受限 preload IPC| M[Electron 主进程]
  O -->|HTTP + Bearer token| S[Mac Sandbox / Cloudflare]
  M -->|启动、停止、健康检查| L[本机 Ollupi 与 runner]
  O -->|item/changed 与 clientTool/list| R
  R -->|clientTool/describe 与 result| O
  R -->|browser describe / act IPC| M
```

Renderer 的网关流量不经过主进程。主进程只解析当前服务器的 URL、token 和 Cloudflare Access 凭据；Renderer 用 `@ollupi/client` 建连接。Cloudflare Access 头由主进程只对当前目标 host 注入。

## 本机启动链路

「在这台 Mac 上开始」走固定顺序：

1. `LocalServer` 为本机 Mac Sandbox 解析 URL、token 和基目录。
2. 启动 `ollupi-sandbox-macos`，用 bearer token 请求 `/health`。
3. 健康检查通过后启动 `ollupi serve --default-sandbox mac`，通过 `OLLUPI_MAC_SANDBOX_*` 把 runner 交给 Ollupi。
4. Ollupi 网关可用后，Renderer 连接并按 domain 同步状态。

退出应用、删除 Desktop 管理的本机服务器，或切换到外部服务器时，本机两个进程一起停止。远端 Ollupi 的 Sandbox 不由这台 Desktop 管理。

## 浏览器是设备工具

内置浏览器在 Electron 主进程里，不在 Ollupi 或 Sandbox 里。Renderer 在 `initialize` 中声明这台 Mac 的 device id 与 `browser_*` 工具目录：

1. Ollupi 把一次浏览器工具调用记成持久化的 device wait。
2. Desktop 从 `item/changed` 或重连后的 `clientTool/list` 取到等待项。
3. 需要按站点判断权限的动作先发 `clientTool/describe`，把主进程给出的 host 和说明交给 Ollupi。
4. Renderer 经 IPC 让主进程的 `AgentBrowser` 执行动作，再用 `clientTool/result` 返回结果。

因此调用能跨网关重连继续等待；应用在动作中退出时，Desktop 不会盲目重做可能已经产生副作用的动作。详见[内置浏览器](/zh/desktop/browser)。

## 数据归属

| 数据 | 位置 |
| --- | --- |
| 身份、会话、记忆、待办、用户设置、运行状态 | `<OLLUPI_HOME>/data/store.sqlite` |
| 模型目录、API key、Sandbox endpoint 与 token | `<OLLUPI_HOME>/data/deployment.sqlite` |
| 服务器列表、当前服务器、远端凭据、设备 id | Electron `userData/settings.sqlite` |
| 主题、语言、面板状态 | Renderer `localStorage` |
| 浏览器登录态 | Electron 的 `persist:browser` partition |

`OLLUPI_HOME` 默认 `~/.ollupi`。`deployment.sqlite` 是运行时部署配置，Desktop 与独立 `ollupi serve` 共用；其中凭据是明文，文件必须为私有的 `0600`。

## 状态到界面

`gateway/session.ts` 每次连接后先 bind 通知、再按顺序同步 domain。工作区先于会话同步；最后同步 device waits。协议 schema 来自同一个 Ollupi checkout，连接时比较 `protocolSha256`。

时间线的完整行走 `thread/changed`、`turn/changed`、`item/changed`。流式正文和思考统一走 `item/delta`，以 `type` 区分内容，`offset` 按 UTF-16 code unit 计数以保证重放不重复；落库后的 `item/changed` 最终替换临时流式文本。

## 代码位置

| 仓库位置 | 职责 |
| --- | --- |
| `apps/desktop/src/main/index.ts` | 生命周期与模块装配 |
| `apps/desktop/src/main/localServer.ts` | 本机 runner + Ollupi 启停 |
| `apps/desktop/src/main/backend/` | 服务器列表、活动目标、Cloudflare 与部署配置 |
| `apps/desktop/src/main/browser/` | `WebContentsView`、Playwright、权限、历史 |
| `apps/desktop/src/renderer/src/gateway/session.ts` | 网关连接、重连和 domain 同步 |
| `apps/desktop/src/renderer/src/domains/device.ts` | device wait 与 `clientTool/*` |
| `apps/desktop/src/shared/browserTools.ts` | Desktop 声明的浏览器工具目录 |
| Ollupi `cmd/ollupi`、`server/` | 网关与运行时装配 |
| Mac runner `main.go` | 外部工作区、命令、文件和终端服务 |

界面组件与品牌用法见 Desktop 仓库的[设计规范](https://github.com/0xfakeSpike/ollupi-desktop/blob/v0.8.23/packages/ui/DESIGN.md)。
