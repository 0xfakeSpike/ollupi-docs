# 长命令不该堵住新会话

2026 年 12 月 5 日 · 调度实验

已经有一批长命令在跑。此刻新开会话问一句“上周改了什么”，要等多久才能把问题交给模型？只盯着全部命令的完工时间，很容易漏掉用户面前这段沉默。

## 分开两种等待

11 月 17 日，[就绪会话开始共享有限的运行槽位](https://github.com/0xfakeSpike/ollupi/commit/82081ecf07d7d5185910eff44179c19b4b03f6db)。槽位约束同时工作的会话数。如果工具一直占着它等命令结束，短问题也只能排在长命令后面。

两天后，[允许转入后台的工具](https://github.com/0xfakeSpike/ollupi/commit/a623cb0c0492da30ad07ab6d67037c83c6dd3336)有了另一条执行路径。后台任务受独立并发上限约束，结果回到发起调用的轮次。复杂度也随之增加，现在需要追踪任务归属、排队与重启后如何回报。

## 同一批长工作，两种等待时间

[归档实验](https://github.com/0xfakeSpike/ollupi/commit/6a9c074e127139bbe4fe27f6d122465dda15359d)使用 v0.35.19，8 核 Apple M1、16 GiB，模拟模型和工具。[实验驱动](https://github.com/0xfakeSpike/ollupi/blob/v0.35.19/bench/background.go)用 256 次各耗时 30 秒的工具调用模拟 64 个用户的长命令，会话和后台各 32 个槽位，每用户最多 4 个后台槽位。每种模式各跑一次，同时插入短请求。

| 指标 | [前台等待](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/background-foreground.txt) | [后台执行](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/background.txt) |
|---|---:|---:|
| 短请求等到首次模型调用，中位数 | 144,488 ms | 16 ms |
| 同一等待的 P99 | 252,257 ms | 12,681 ms |
| 整批耗时 | 257.4 s | 243.1 s |
| 峰值 RSS | 124 MB | 129 MB |

32 个位置跑 256 个命令，理想情况下也需要八批，共 240 秒。整批用时接近这个下限，最大的变化发生在新请求第一次得到服务的时刻。

**16 毫秒从提交开始，计到模拟模型服务收到首个请求为止。** 后台模式下，短请求从进入到完成的中位数为 5.1 秒，排队最慢的那部分仍可能等十几秒。真实模型的网络延迟、限流和任务分布还会改变结果。

## 拆开验证

[调度测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/schedule/schedule_test.go)检查有限槽位怎样接纳会话。[后台测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/run/run_test.go)检查结果回到发起它的轮次。要复核延迟，请沿表头查看原始输出及[完整实验条件](/zh/benchmarks/)。

在引擎仓库的 `v0.35.39` 运行

```sh
go test -tags sqlite_fts5 ./schedule ./run -count=1 -run '^(TestConversationsRunInTheSlotsThereAre|TestABackgroundCallReportsToTheTurnThatLaunchedIt)$' -v
```

[回到开发年表](/zh/journal/)
