# 开发手记

Ollupi 的核心问题是怎样在有限的服务器和模型配额下，运行大量跨越进程生命周期的 Agent 会话。这里记录从 Go 运行时、SQLite 存储到多用户调度、分片接管和应用验证的工程工作。

## 三个值得深入的设计

**[每个人都有配额，为什么还要等四分钟？](/zh/journal/fairness)**<br>
一个用户的模型请求还没发出去，就可能挤占其他人的执行槽位。沿着数据库查询、锁内复查和 33 用户实验，看限额改变了谁的等待时间。

**[旧进程醒来后还能写吗？](/zh/journal/takeover)**<br>
进程停顿跨过了整个租期。把租约、存储层的代次检查和外部调用的未知结果拆开，才能说清接管到底保证了什么。

**[一条写连接，如何不被慢订阅者拖住？](/zh/journal/ordering)**<br>
数据库已经提交，发起写入的函数却还没返回。两个队列、一个分发协程和一个故意卡住的测试解释了原因。

[在本机重现实验](/zh/app/experiment) · [查看全部测量](/zh/benchmarks/) · [实现笔记索引](/zh/journal/library)

## 2026 年 12 月 · 会话与应用

**12 月 13 日　[先读项目，再分派](/zh/journal/routing)**<br>
引擎、应用、文档三个仓库的名字都差不多。怎么让 Super Agent 读到今天的分工，又不让一段 README 替用户下命令？从桌面入口到待办与目标会话，一次交接涉及哪些状态？

**12 月 12 日　[断线后，这条消息发出去了吗？](/zh/journal/submission)**<br>
从空会话和重复提交两个故障出发，沿着一次点击看 Desktop 和引擎如何认出同一次发送。

**12 月 12 日　[摘要不能吞掉新附件](/zh/journal/context)**<br>
同一天的几次改动逐步缩小允许被摘要替换的范围。最难处理的输入，恰好在摘要生成途中到达。

**12 月 12 日　[记忆要经得起复核](/zh/journal/memory)**<br>
为偏好留一点位置，把项目决定限定在项目里，还要让用户改过的笔记经得住迟到的后台结果。

## 2026 年 12 月 · 让结果可以检查

- **12 月 9 日**　[实验性轨迹回放](https://github.com/0xfakeSpike/ollupi/commit/e820a2219fdc9aee829ce2c9a4f09f50441fecc1)用提交号记录工作区起点，单独比较候选经验。未提交的文件内容无法凭提交号复原。[仍待验证的条件](/zh/roadmap)
- **12 月 7 日**　[按片段保存模型输入](https://github.com/0xfakeSpike/ollupi/commit/380d45fa92bf1333ab9ceeea739db29630d8145c)。界面里能翻到一条旧消息，并不代表这次模型看到了它。[怎么读调用轨迹](/zh/engine/traces)
- **12 月 5 日**　[归档 27 组原生测量](https://github.com/0xfakeSpike/ollupi/commit/6a9c074e127139bbe4fe27f6d122465dda15359d)。从中选了两组拆开讲。看[重启后如何处理结果未知的操作](/zh/journal/recovery)，或看[长命令怎样让出会话槽位](/zh/journal/slots)。

## 2026 年 10 月至 11 月 · 工作如何持续

- **11 月 29 日**　Desktop [在 Mac 上启动服务](https://github.com/0xfakeSpike/ollupi-desktop/commit/ea78198eb3ef9c5f071384b8ba25686d2e469675)，[把浏览器留在设备上](https://github.com/0xfakeSpike/ollupi-desktop/commit/23de4140a6bfcce1a45ead1bb6bcf2f8bc75c6f9)。这解释了关窗口、退出应用和断开远端连接为何有不同后果。
- **11 月 24 日**　存储层引入[只读连接池和单写连接](https://github.com/0xfakeSpike/ollupi/commit/00fd45a3dfed9db8551dd8c370395c48e5407dbd)，再把[写入和事件通知排队](https://github.com/0xfakeSpike/ollupi/commit/d1211d18dffdbcc84a626365f8d27c55042aa8d7)，让通知期间的等待移出持锁区。
- **11 月 17–19 日**　[就绪会话进入有限槽位](https://github.com/0xfakeSpike/ollupi/commit/82081ecf07d7d5185910eff44179c19b4b03f6db)，[定时任务向会话投递消息](https://github.com/0xfakeSpike/ollupi/commit/ebff4fb7c329d74f68e8c10ef12d39e684f32b28)，[慢工具可转入后台](https://github.com/0xfakeSpike/ollupi/commit/a623cb0c0492da30ad07ab6d67037c83c6dd3336)。三者一起决定等待中的工作会占用什么资源。
- **11 月 5–17 日**　加入[单用户执行上限](/zh/journal/fairness)和[分片接管保护](/zh/journal/takeover)，分别约束谁能获得执行资源、谁能提交写入。
- **10 月 17 日**　[Go 运行时的起点](https://github.com/0xfakeSpike/ollupi/commit/acfb8e4f1d8f0d608608d5f6711c6e1dd7a50e20)。今天的结构见[实现笔记索引](/zh/journal/library)。

[产品随笔](/zh/articles/) · [全部基准](/zh/benchmarks/) · [待验证的想法](/zh/roadmap)
