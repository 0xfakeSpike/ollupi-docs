---
layout: home
title: Ollupi
hero:
  name: Ollupi
  text: 池化调度 agent 的运行时
  tagline: 会话、模型请求和后台工具各有并发上限。会话等待审批时让出槽位，进程重启后从持久化日志恢复。
  image:
    src: /logo/mark.svg
    alt: Ollupi
  actions:
    - theme: brand
      text: 安装桌面端
      link: /zh/app/install
    - theme: alt
      text: 部署引擎与沙箱
      link: /zh/integrate/deploy
    - theme: alt
      text: 项目概览
      link: /zh/intro/overview
features:
  - title: 嵌入 Go 服务
    details: 配置模型和沙箱，启动宿主，跑通第一轮任务。
    link: /zh/integrate/embed
  - title: 编写客户端
    details: 连接网关、完成握手、发送消息并接收轮次事件。
    link: /zh/integrate/client
  - title: 评估运行容量
    details: 查看不同并发下的轮次延迟、内存占用和重启恢复实测。
    link: /zh/benchmarks/
---
