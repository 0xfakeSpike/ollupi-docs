# Ollupi 使用手册

想弄清 Ollupi 怎么跑，最快的方式是在自己机器上制造一次拥塞。只要有 Go 工具链，几条命令就能让五个模拟用户争用同一组执行槽位。

## 先跑引擎

| 想验证什么 | 从哪里开始 | 结果看哪里 |
|---|---|---|
| 一个用户会不会堵住所有人 | [本机跑多用户实验](/zh/app/experiment) | 对比两组首个模型请求的等待时间 |
| 进程被杀后如何恢复 | [运行恢复测试](/zh/journal/takeover) | 检查未关闭的轮次、重复调用和过时写入 |
| 如何在现有 Go 服务里托管 Agent | [嵌入引擎](/zh/integrate/embed) | 提交消息，从事件流读回完成的轮次 |
| 需要一台独立运行的服务 | [启动服务器](/zh/operate/server) | 依次检查沙箱、网关和一次真实调用 |

实验自带模拟模型和临时工作目录。真实调用需要模型和执行环境。仓库里的 Go quickstart 使用 Cloudflare 沙箱，需要额外凭据。

## 再决定部署方式

先根据[容量与限流](/zh/integrate/capacity)设置模型并发、会话与后台任务上限。要跨进程分配用户，再看[分片部署](/zh/integrate/deploy)和[运维](/zh/integrate/operations)。对不互信的用户，宿主还要承担身份认证、执行隔离和资源限制。

## 想直接使用现成应用

[Desktop 和 iOS](/zh/app/clients)是两种应用案例。可以从 [Mac 上的练习](/zh/app/desktop)开始，检查文件、处理审批，再让原会话定时复查。已有应用用户可以[按问题查操作](/zh/reference/features)。
