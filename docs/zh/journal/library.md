# 实现笔记索引

从[开发手记](/zh/journal/)里的问题出发，在这里沿一件工作的执行过程追到源码。

## 一次请求经过哪里

1. [引擎架构](/zh/engine/architecture)与[执行模型](/zh/engine/execution)串起消息、调度和工具。[持久化](/zh/engine/persistence)说明中断后能恢复到哪里。
2. [中枢](/zh/engine/hub)决定工作交给哪个项目。[工作区](/zh/engine/workspace)、[审批](/zh/engine/permissions)和[沙箱](/zh/engine/sandbox)分别限定文件位置与可执行操作。
3. [上下文](/zh/engine/context)、[记忆](/zh/engine/memory)和[调用轨迹](/zh/engine/traces)回答“这个答案用了哪些材料”。
4. [桌面端架构](/zh/desktop/architecture)与[本地服务](/zh/desktop/sidecar)说明应用如何启动、连接和退出。[内置浏览器](/zh/desktop/browser)单独解释设备边界。

## 哪些设计能经得起负载

[为什么要把 agent 放进池子](/zh/intro/why)讲动机。[基准](/zh/benchmarks/)给出测量条件和结果，再从[容量](/zh/integrate/capacity)、[分片与租约](/zh/engine/sharding)、[部署](/zh/integrate/deploy)和[运维](/zh/integrate/operations)查看约束。

## 宿主如何组合这些能力

[Go 宿主](/zh/integrate/embed) · [扩展点](/zh/integrate/extend) · [配置参考](/zh/integrate/config) · [安全边界](/zh/engine/security)

[核心概念](/zh/intro/concepts) · [术语表](/zh/reference/glossary) · [产品随笔](/zh/articles/) · [后续探索](/zh/roadmap)
