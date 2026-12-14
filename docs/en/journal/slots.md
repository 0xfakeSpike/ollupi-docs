# A separate queue for slow tools

December 5, 2026 · Scheduling experiment

A batch of long commands is running. Open another conversation and ask “what changed last week?” How long before the question even reaches the model? Total batch time can hide this silence.

## Separate two kinds of waiting

On November 17, [runnable conversations began sharing finite slots](https://github.com/0xfakeSpike/ollupi/commit/82081ecf07d7d5185910eff44179c19b4b03f6db). Slots bound active conversations. If every slot waits for a command, even a short question queues behind the batch.

Two days later, [eligible tools gained a background path](https://github.com/0xfakeSpike/ollupi/commit/a623cb0c0492da30ad07ab6d67037c83c6dd3336). Background tasks have separate concurrency limits. Results return to the initiating turn. This adds bookkeeping for ownership, queues and reporting after restart.

## The same long workload, two waits

The [archived experiment](https://github.com/0xfakeSpike/ollupi/commit/6a9c074e127139bbe4fe27f6d122465dda15359d) used v0.35.19 on an eight-core Apple M1 with 16 GiB, simulated models and tools. The [driver](https://github.com/0xfakeSpike/ollupi/blob/v0.35.19/bench/background.go) simulated long commands with 256 tool calls of 30 seconds each across 64 users. There were 32 conversation slots and 32 background slots, with four background slots per user. One run per mode inserted short probes throughout.

| Metric | [Foreground](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/background-foreground.txt) | [Background](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/background.txt) |
|---|---:|---:|
| Median probe wait to first model call | 144,488 ms | 16 ms |
| P99 of that wait | 252,257 ms | 12,681 ms |
| Batch time | 257.4 s | 243.1 s |
| Peak RSS | 124 MB | 129 MB |

At 32 slots, even a perfect schedule needs eight batches, or 240 seconds. Both totals approach that floor. The largest change is when new requests first get service.

**The 16 ms interval runs from submission to the first request reaching the simulated provider.** Median end-to-end probe time in background mode was 5.1 seconds. Tail waits still exceeded ten seconds. Network latency, provider limits and workload mix will affect real results.

## Test the mechanisms separately

The [scheduler test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/schedule/schedule_test.go) checks slot admission. The [background test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/run/run_test.go) checks that results reach the initiating turn. For latency use the linked raw outputs and [experiment details](/benchmarks/).

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./schedule ./run -count=1 -run '^(TestConversationsRunInTheSlotsThereAre|TestABackgroundCallReportsToTheTurnThatLaunchedIt)$' -v
```

[Back to the timeline](/journal/)
