# 摘要不能吞掉新附件

2026 年 12 月 12 日 · 模型输入与会话历史

在一段很长的对话里上传表格，紧接着补一句“只比较最后两列”。如果压缩逻辑只保护最后一条消息，就会留下一条无从执行的指令。**最新的一条，和所有还没被模型读过的输入，是两个集合。**

## 连续几次改动解决了不同的问题

1. [工具按需加载](https://github.com/0xfakeSpike/ollupi/commit/a57b46c7440fbcc922711f788133613f7397892a)。先把核心工具交给模型，少用的定义等需要时再载入。给任务留出空间，代价是可能多一次发现工具的往返。
2. [保留最近几轮的原文](https://github.com/0xfakeSpike/ollupi/commit/bf748adfb4ea12dc10999a695c0e00b239f3e871)。摘要从较早的连续历史开始。最近一次工具给出的精确数值和文件名还有机会直接使用。
3. [保护尚未处理的输入](https://github.com/0xfakeSpike/ollupi/commit/cb007b7e1ed379ae21f97112c9306d3cb65a4dce)。一轮里也会有多次交换。再长的轮次，也要让尚未读取的附件和补充要求一起抵达。
4. [推迟不划算的压缩](https://github.com/0xfakeSpike/ollupi/commit/340aa6c1111bfd2de7868a53b5985aa3a47fe0a9)。先缩短旧工具输出。即使窗口已用八成，若能替换的历史还不到预算的一成，常规压缩也先等一等。越过硬上限时另作处理。

## 两种顺序

用户在上一轮生成回复时就发来了下一轮要求。日志按到达时间追加，模型输入却按轮次组织。若只记“已经总结到序号 80”，一条提前排队、序号更小的消息可能被误判为读过了。

检查点记录覆盖终点，回放时在对话实际排列顺序里找到它。压缩过程中又到的输入，也需要在交给助手之前重新纳入。可以对照[当次请求的片段](/zh/engine/traces)和[完整的窗口规则](/zh/engine/context)检查。

这个选择保住了新证据，也留下一个必须直说的失败条件。若新附件本身就装不进窗口，再多摘要也无济于事。此时应提示拆分材料。

## 三个容易漏掉的用例

[窗口测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/prompt/compaction_test.go)把旧检查点、文件和补充要求放在一起，另测排队导致的顺序差异。[运行测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/run/run_test.go)则让新输入在压缩途中抵达，检查它最终交给了助手。

在引擎仓库的 `v0.35.39` 运行

```sh
go test -tags sqlite_fts5 ./prompt ./run -count=1 -run '^(TestFollowUpAndAnOldCheckpointDoNotDisplaceAFreshFile|TestCheckpointBoundaryUsesTranscriptOrder|TestInputArrivingDuringCompactionReachesAgent)$' -v
```

[回到开发年表](/zh/journal/)
