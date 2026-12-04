# 项目概览

Ollupi 是一个池化调度 agent 的运行时，由三个运行组件组成：Go 引擎/服务端、Desktop 客户端与编排器、独立的 macOS runner。引擎接收任意数量的 agent 会话，在固定上限内调度执行，超出上限的工作排队等待；会话、模型调用和工具调用分别有自己的池和上限。

| | ollupi | ollupi-desktop | ollupi-sandbox-macos |
|---|---|---|---|
| 定位 | Go 引擎、可嵌入库与 `ollupi serve` 服务 | Electron 客户端与本地/远程运行时编排器 | 带认证的 macOS Seatbelt runner |
| 适用场景 | 单用户或多用户部署 | 在 Mac 上操作本地或远程 Ollupi | 在 Mac 上执行引擎任务，可随 Desktop 打包或独立运行 |
| 部署形态 | 一个进程承载一个分片里的用户和会话 | 连接本地或远程引擎；需要时分别启动打包的本地服务 | 一个服务提供固定根任务和受管工作区 |
| 对外接口 | 基于 WebSocket 的 JSON-RPC 2.0 | 桌面界面与设备工具 | 引擎 Mac provider 使用的 HTTP/WebSocket runner 契约 |
| 仓库 | [0xfakeSpike/ollupi](https://github.com/0xfakeSpike/ollupi) | [0xfakeSpike/ollupi-desktop](https://github.com/0xfakeSpike/ollupi-desktop) | [0xfakeSpike/ollupi-sandbox-macos](https://github.com/0xfakeSpike/ollupi-sandbox-macos) |

这份文档快照对应引擎 `v0.35.19`、Desktop `v0.8.23`。

设计动机与取舍见[agent 需要一个池子](/zh/intro/why)。

![Ollupi 架构](/images/architecture.svg)

## 三个组件的关系

- **引擎**负责会话、调度、持久化、工具、权限、沙箱 provider 编排、记忆、定时任务、搜索与协议。它可以直接运行、使用发布的 Linux 容器，或嵌进别的 Go 宿主。
- **Desktop**是客户端和编排器，只连接 Ollupi 服务。本地模式分别启动打包的引擎和 Mac runner；远程模式连接选定的服务端。浏览器能力以设备工具提供给引擎。
- **Mac runner**负责 macOS 上的命令和文件执行，支持固定任务根目录和 provider 管理的工作区；非回环地址部署时用 token 和 TLS 保护，也可以脱离 Desktop 独立运行。
- Desktop 与其他客户端只通过协议和引擎通信，类型由引擎协议描述生成。引擎通过 sandbox provider 连接本机/远程 Mac runner、Cloudflare 或宿主自定义的执行后端。

分层原则：逻辑归属于拥有它的那一层；引擎已实现的能力，桌面端不重复实现。

## 阅读路线

| 目标 | 入口 |
|---|---|
| 使用桌面端 | [桌面端上手](/zh/app/install) |
| 将引擎嵌入自有服务 | [把引擎嵌进服务](/zh/integrate/embed)、[协议](/zh/integrate/protocol) |
| 在 Mac 或远程沙箱执行任务 | [沙箱提供者](/zh/engine/sandbox)、[部署](/zh/integrate/deploy) |
| 了解系统原理 | [核心概念](/zh/intro/concepts)、[架构总览](/zh/engine/architecture)、[执行模型](/zh/engine/execution) |
| 查看性能数据 | [性能基准](/zh/benchmarks/) |
| 查询功能清单 | [功能清单](/zh/reference/features) |
| 了解设计取舍 | [设计决策](/zh/reference/decisions)、[开发历程](/zh/reference/history)、[文章](/zh/articles/) |
| 了解后续计划 | [路线图](/zh/roadmap) |

## 文档来源

全部页面维护于 [ollupi-docs](https://github.com/0xfakeSpike/ollupi-docs) 仓库；图片与 logo 维护于引擎仓库的文档目录，构建时同步至本站。
