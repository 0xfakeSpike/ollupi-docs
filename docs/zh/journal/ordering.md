# 一条写连接，如何不被慢订阅者拖住？

2026 年 11 月 24 日 · SQLite、事件顺序与背压

用户 A 改了设置。监听这次提交的回调卡住了。此时用户 B 也改了设置。B 的改动能先被读到吗？B 的调用能先返回吗？

在 Ollupi 里，这两个问题的答案分别是**能**和**要等通知**。理解这一区别，就能读懂存储层如何在写入吞吐、事件顺序和调用方可见性之间取舍。

## 一天里的三处变化

- [按提交序号通知](https://github.com/0xfakeSpike/ollupi/commit/c13cd1d8d57eeab67d91a1e1dab5ad6ee5cd8310)。如果事务结束后各自启动 goroutine 通知，即使提交顺序已经确定，消费者看到的顺序仍可能反过来。
- [读连接池与单写连接](https://github.com/0xfakeSpike/ollupi/commit/00fd45a3dfed9db8551dd8c370395c48e5407dbd)。普通快照读走四条只读连接。写入继续排队，一处决定提交顺序。
- [把写入和事件各自排队](https://github.com/0xfakeSpike/ollupi/commit/d1211d18dffdbcc84a626365f8d27c55042aa8d7)。如果让写入者一直等到所有回调执行完，最慢的订阅者就决定整个分片何时可以写下一笔。

## 找出三个不同的时刻

| 时刻 | 发生了什么 |
|---|---|
| 提交 | [写协程](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite.go)在事务内为事件分配序号，事务提交后，新开的快照可以看到改动 |
| 入队 | 写协程把整批事件交给[有界队列](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/feed.go)，随后就可以处理下一次写入 |
| 通知完成 | 单个分发协程按队列顺序交付各批事件，完成回调才唤醒等待这次更新结果的调用方 |

所以在 A 的回调阻塞时，B 可以提交，但 B 的通知排在 A 后面。只有产生事件的成功写入才经过这条通知路径。调度器、网关和记忆提取共用这条事件流。

## 压力去了哪里

队列最多缓存 1,024 批。它吸收一段短暂停顿，持续变慢的回调最终仍会填满队列，把背压传给写协程。订阅者适合做的是唤醒自己的工作循环。若在同一分发回调里同步等待另一笔需要通知的写入，就可能等到自己。

这个约束也解释了[调度器](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/schedule/schedule.go)为什么只需要一个容量为 1 的唤醒通道。多个“有活了”可以合并。该做哪些事，始终从数据库的就绪集合里查。

## 测试如何分辨“已提交”和“已返回”

[测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/feed_test.go)故意让 A 的订阅回调等在一个通道上，再由另一条协程更新 B。它从新快照轮询 B 的值，读到新值后才释放 A。若测试先等待 B 的更新调用返回，就会把本来要区分的两个时刻混在一起。以下命令在引擎仓库 v0.35.39 运行。

```sh
go test -tags sqlite_fts5 ./store/sqlite -count=1 -v \
  -run '^(TestCommitsGoOnWhileAListenerIsSlow|TestCommitsAreToldInTheOrderOfTheirSeq|TestReadsGoOnWhileAWriteIsOpen)$'
```
