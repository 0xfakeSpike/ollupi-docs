# 旧进程醒来后还能写吗？

2026 年 11 月 5 日至 12 月 5 日 · 分片、租约与写入保护

进程 A 持有分片，突然长时间停顿。目录里的租约过期，备用进程 B 接手。A 又恢复了。此刻两边都握着数据库连接。即使路由器只把新请求送到 B，A 身上仍可能有一个等着提交的结果。

## 租约决定谁接手，数据库决定谁能写

[11 月 5 日加入租约](https://github.com/0xfakeSpike/ollupi/commit/0e7688f90466dbae6cfd6c02ca4b3005d4199332)，[11 月 12 日把保护扩展到每次分片写入](https://github.com/0xfakeSpike/ollupi/commit/f30491502314799079d7ff7a585a11046fe9df8a)，[11 月 17 日把租约判定交给目录的时钟](https://github.com/0xfakeSpike/ollupi/commit/8874aa24a21a16974599aa0879d129842ed3ea98)。三个改动处理的是不同的故障窗口。

1. [分片成员](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/shard/shard.go)获取租约和递增的代次 `epoch`。续约以租期的三分之一为间隔。连续失败达到本地安全期限，就取消服务。
2. 新持有者先调用 `Fence` 写入代次，再启动服务。假设 B 已把库内代次从 7 推进到 8，迟到的 A 不能把它降回 7。
3. [存储层](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite.go)在写事务里读取库内代次，和本进程记录的代次核对。A 再尝试写入时得到 `ErrShardLost`。

把检查放进写事务很关键。若只在处理请求时查一次，校验与提交之间仍容得下一次接管。保护范围到分片数据库为止。A 先前已经发出的外部请求，要按[中断调用](/zh/journal/recovery)处理。

## 接管的代价

v0.35.19 的[普通重启](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash.txt)在 500 个会话中终止进程 30 次，重启中位数 29 ms。[备用接管](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash-lease.txt)使用 1,500 ms 租约、400 个会话、8 次终止，中位数 1,427 ms。故障后备用进程可能要等租约过期。两组负载不同，不能把差值全归于租约。

同批[扩展测量](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/shards.txt)在一台机器上经路由分配 4,096 个会话。分片从 1 增至 2、4，吞吐为 93.5、108.6、120.1 轮/秒。每项各跑一次，8 核 Apple M1、16 GiB，模拟模型和工具。这个结果显示同机多个写入路径的收益上限受整机资源影响，跨主机扩展仍待测量。备用进程也需要访问原库和附件，租约本身不会复制数据。

## 复现旧持有者被拒绝

[目录测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/catalog/catalog_test.go)检查独占与放置，[存储测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite_test.go)用两个持有者检查旧写入，[实验测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/bench/bench_test.go)分别覆盖进程中断和路由到多分片的路径。以下命令在引擎仓库 v0.35.39 运行。

```sh
go test -tags sqlite_fts5 ./catalog ./store/sqlite ./bench -count=1 -v \
  -run '^(TestOneProcessHoldsAShard|TestNewUsersAvoidABusyShard|TestALaterHolderFencesTheOneBefore|TestCrash|TestShards)$'
```

[分片结构图](/zh/engine/sharding) · [部署约束](/zh/integrate/deploy)
