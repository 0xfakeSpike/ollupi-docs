# 项目概览

Ollupi 是一个池化调度 agent 的运行时，由三个运行组件组成：Go 引擎/服务端、Desktop 客户端与编排器、独立的 macOS runner。引擎接收任意数量的 agent 会话，在固定上限内调度执行，超出上限的工作排队等待；会话、模型调用和工具调用分别有自己的池和上限。

| 组件 | 职责 |
|---|---|
| [ollupi](https://github.com/0xfakeSpike/ollupi) | 引擎。管理会话、调度、持久化和网关，可独立部署或嵌入 Go 服务。 |
| [ollupi-desktop](https://github.com/0xfakeSpike/ollupi-desktop) | macOS 客户端。连接远程引擎，或在本机分别启动引擎和 Mac runner。浏览器工具在这台 Mac 上执行。 |
| [ollupi-sandbox-macos](https://github.com/0xfakeSpike/ollupi-sandbox-macos) | Mac 执行服务。经 HTTP 接收引擎的任务，运行配置好的命令，或管理项目检出、文件与终端。 |

文档对应引擎 `v0.35.19`、Desktop `v0.8.23`。引擎通过沙箱提供者连接 Mac runner、Cloudflare 或宿主提供的执行环境。

## 阅读路线

| 目标 | 入口 |
|---|---|
| 使用桌面端 | [桌面端上手](/zh/app/install) |
| 将引擎嵌入自有服务 | [把引擎嵌进服务](/zh/integrate/embed) |
| 在 Mac 或远程沙箱执行任务 | [沙箱提供者](/zh/engine/sandbox)、[部署](/zh/integrate/deploy) |
| 了解系统原理 | [核心概念](/zh/intro/concepts)、[架构总览](/zh/engine/architecture)、[执行模型](/zh/engine/execution) |
| 查看性能数据 | [性能基准](/zh/benchmarks/) |
| 开发客户端 | [客户端接入](/zh/integrate/client)、[网关协议](/zh/integrate/protocol) |
| 查找具体功能 | [功能索引](/zh/reference/features) |
| 理解池化的取舍 | [为什么使用池化调度](/zh/intro/why) |
| 了解后续计划 | [路线图](/zh/roadmap) |
