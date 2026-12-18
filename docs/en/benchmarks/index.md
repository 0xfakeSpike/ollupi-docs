# Benchmarks

The experiments below cover connection capacity, scheduling, persistence and recovery. Hardware, simulated delays and concurrency limits vary between suites, so differences in throughput cannot be attributed to code changes alone.

## WebSocket connections on one shard · 18 December 2026 {#connections}

**One shard held 85,000 idle WebSocket connections for 180 seconds with zero observed disconnects.** The driver and gateway shared an Apple M6 (12 logical cores, 32 GiB) running macOS arm64 and Go 1.27.5. The [tested code](https://github.com/0xfakeSpike/ollupi/commit/2ea605bb6bfa3d96ca0d439b5fac3c48bd23b32f) used default admission and heartbeat settings. The run excluded TLS and model inference.

![One shard held 85,000 idle connections for 180 seconds without a drop. At 90,000 it recorded 143 disconnects.](/images/bench-connections.svg)

Each test user connected over loopback. The driver counted a socket as live only after the WebSocket handshake and a successful JSON-RPC `initialize` exchange. During each hold the client kept reading and answered gateway Pings every 30 seconds. The driver submitted no turns or sustained application messages. A reconnect repeated initialization.

| Target | Final client / gateway count | Disconnect events | Shard RSS | Peak window P99 for successful heartbeats |
| ---: | ---: | ---: | ---: | ---: |
| 80,000 | 80,000 / 80,000 | 0 | 4,825.3 MiB | 32.8 ms |
| 85,000 | 85,000 / 85,000 | 0 | 4,937.1 MiB | 1.31 s |
| 90,000 | 89,998 / 89,999 | 143 | 5,163.9 MiB | 6.29 s |

Each step lasted 180 seconds after connecting. The heartbeat column shows the highest P99 histogram bucket upper bound across sampling windows. At 85,000, some successful heartbeats already approached the 15 s timeout. At 90,000, the gateway attributed all 143 closures to heartbeat timeouts. Most connections recovered. The driver took the final snapshots separately and stopped because the counts had fallen short of the target. This short run did not establish a sustained capacity limit.

[Report and command in Chinese](https://github.com/0xfakeSpike/ollupi/blob/b6faaa86be167b26de5e1c6427d3b94198b60bc2/bench/results/conns-2026-12-18/ladder.md) · [Raw log](https://github.com/0xfakeSpike/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder.log) · [Host samples](https://github.com/0xfakeSpike/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder-host.log)

[A separate v0.35.19 test](https://github.com/0xfakeSpike/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/v0.35.19/shards.txt) ran on an Apple M1 with simulated models and tools. Each of 64 users shared a single WebSocket across 64 sessions. One shard completed 12,288 turns at 95.1 turns/s over direct connections. Throughput at 85,000 active sockets remains unmeasured.

## Asynchronous scheduling · 18 December 2026 {#async}

Development snapshot [`d1f258b`](https://github.com/0xfakeSpike/ollupi/commit/d1f258b2c8f20e4863af40a127f2adf3a1a4fe33) ran 23 tests serially on an Apple M6 (12 logical cores, 32 GiB), macOS 27.2.1 and Go 1.27.5 arm64. Each run called the Host directly with a fresh SQLite database, the real scheduler, Feed and HTTP model client. Models and tools used simulated delays. The tests bypassed the gateway.

The 22 runs with failure counters reported **0 failed turns and 0 HTTP 429 responses across 20,889 turns**, including probes. The 60 s soak is separate. [Report in Chinese](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/README.md) · [Parameters and raw output](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/runs.log)

### Throughput and turn latency {#mixed}

One user ran two consecutive turns per session with 32 agent slots and 100 tool slots. Each turn made three simulated model requests (250 ± 20 ms each) and two foreground tool calls (100 ms each). Timing starts just before `App.Send` and ends on receipt of `TurnEnded`.

![At 32 model permits, going from 128 to 512 sessions raised throughput from 38.5 to 40.6 turns/s and P99 from 3.5 to 12.8 s](/images/bench-stress-capacity.svg)

At 32 permits and about 0.75 s of model time per turn, nominal capacity was 42.7 turns/s. With 128 sessions the system already handled 38.5 turns/s. Increasing to 512 sessions added about 5.5% throughput while P99 grew to 3.7 times its previous value. The first three rows show medians of three runs each. The last two ran once each.

The next sweep held **128 sessions** fixed and raised the client and simulated provider limits together. [All seven settings](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/steady.csv)

| Model permits | Runs | Turns/s | P99 (s) | Peak RSS (MiB) |
|---:|---:|---:|---:|---:|
| 32 | 3 | 38.5 | 3.5 | 70 |
| 64 | 1 | 72.1 | 2.0 | 77 |
| 128 | 1 | 101.7 | 1.5 | 98 |

### Why users with separate quotas still wait {#shared-window}

Eight users each kept four sessions with four model permits apiece. A heavy user had 16 separate permits. With 32 agent slots, each turn made one simulated request (150 ± 20 ms). The driver submitted for 8 s and then drained the work. Wait measures submission to the first request reaching the provider. The chart covers only the eight other users.

![From 960 to 1,152 heavy sessions, median wait for other users rose from 7 to 1,325 ms and completed turns fell from 1,521 to 197](/images/bench-stress-users.svg)

A session waiting for a model releases its agent slot but still counts toward the scheduler’s shared limit of 1,024 sessions. As total sessions rose from 992 to 1,184, median wait for the other users rose from 7 to 1,325 ms. A repeat recorded 1,306 ms.

[A diagnostic run](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/window.log) raised both the ready queue and session limits to 1,280. With the same 1,184 sessions, median wait was 7 ms. This single run cannot isolate the effect of each limit. Defaults stayed unchanged. [Earlier per-user slot experiment](/journal/fairness)

### Bursts, slow tools and sustained load {#stress-cases}

- **Burst** — 4,096 sessions each made one simulated request (150 ± 20 ms) with no tools. With 32 permits, submission took 2.07 s of the 20.4 s total for the main requests. Throughput was 201.0 turns/s with an 18.1 s P99. The v0.35.19 test below made multiple calls per turn at the same session count. [Timeline](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/burst-4096.csv)
- **Slow tools** — 16 users issued 256 calls of 1.5 s each with 64 model permits and 100 shared tool slots. Another user submitted a short session every 100 ms. Median wait to the first model request was 17 ms with foreground tools and 16 ms with background tools. Median turn times were 1.2 and 1.1 s respectively. Each mode ran once, with 46 and 47 probes.
- **Sustained load** — 128 mixed sessions ran with 32 permits. Each session was replaced after eight turns. Over 60 s the driver observed 2,432 ended turns (40.5/s) and 70–77 MiB RSS including the driver. The samples exclude the final drain and cannot establish long-term memory trends. [Six samples](https://github.com/0xfakeSpike/ollupi/blob/main/bench/results/stress-2026-12-18/soak.csv)

## v0.35.19 native suite

On 5 December 2026, 27 native Ollupi workloads ran serially on an 8-core Apple M1 with 16 GiB RAM and Go 1.27.0, once per workload. In the capacity sweep, each session ran three consecutive turns. Three simulated model calls and two tools give a nominal 17 s per turn. Across six concurrency levels, 36,864 turns ended with 0 failures.

![Median turn duration and peak RSS at six concurrency levels](/images/bench-capacity-v0.35.19.svg)

| Sessions | Turn p50 (s) | p99 (s) | Turns/s | Peak RSS (MiB) |
| --- | --- | --- | --- | --- |
| 512 | 17.2 | 21.6 | 24.6 | 185 |
| 1,024 | 17.5 | 22.0 | 49.3 | 314 |
| 1,536 | 17.8 | 22.9 | 71.9 | 444 |
| 2,048 | 22.5 | 28.0 | 80.1 | 533 |
| 3,072 | 30.2 | 36.4 | 91.6 | 716 |
| 4,096 | 40.7 | 48.0 | 94.0 | 897 |

- Over eight minutes of growing history, mean history per session rose from 9 to 67 turns and window p50 rose from 3.49 to 11.99 s (first and last 30-second samples). Store counters cover the writer handle. Read-pool and write-queue waits need separate instrumentation.
- With a quota of 256 calls, a burst of 3,000 turns took 182.3 s with 0 HTTP 429 responses. After 30 process kills, 600 turns completed with 0 duplicate tool executions.
- At 4,096 sessions, v0.18.0 recorded a p50 of 48.2 s on an 8 GiB M1. This run recorded 40.7 s. Each version has one observation on its respective machine.

| Workload | v0.35.19 result |
| --- | --- |
| Parked sessions | 50,000 waiting sessions used 68.3 MiB RSS and 393.8 MiB on disk |
| [Background tools](/journal/slots) | With 32 conversation slots and 256 simulated 30 s calls, median wait to the first model request fell from 144.5 s in foreground mode to 16 ms in background mode |
| [Multi-user scheduling](/journal/fairness) | With 512 slots and one user keeping 1,024 sessions busy, capping each user at 64 slots cut the other 32 users’ median wait to first model request from 254.3 s to 8 ms |
| Same-machine shards | 4,096 sessions routed to one, two and four shards ran 93.5, 108.6, 120.1 turns/s respectively |
| Mixed load and subagents | 1,000 scheduled jobs drained in 57.3 s. With eight subagents per parent, 576 turns ended with 0 failures |
| Bounded history | Replacing sessions every ten turns gave 35,001 turns ended during the eight-minute sampling period, with 150–174 MiB RSS |
| Reconnection after restart | The driver recorded 8,000 reconnect events in 78.2 s on the direct path and 4,000 in 41.6 s through the router |

[All results, including shards, user fairness, raw logs and timelines](https://github.com/0xfakeSpike/ollupi/tree/main/bench/results/v0.35.19)

## v0.18.0 baseline and harness comparison

**Conditions**: Ollupi v0.18.0, 2026-11-19, Apple M1 (8 cores, 8 GB), one SQLite database, one run per experiment. The engine is real (host, database, scheduler, gateway); only the model and the tools are simulated. The simulated model is reached through the real OpenAI client and answers 429 when more requests are in flight than its quota allows. Unless an experiment says otherwise, a model call takes 5 s ± 2 s, a tool call 1 s, and a turn makes 3 model calls and 2 tool calls: 17 s alone. Every number has its raw output in the engine repository's `bench/results/` and `bench/compare/results/`; the method and the commands are in `bench/README.md`.

### Comparison

![Four harnesses under the same load](/images/bench-compare.svg)

The same simulated model and the same driver for all four. Ollupi runs as a process of its own and the driver reaches it over its protocol, with every 64 sessions belonging to one user on a connection of their own. Memory is phys_footprint of the process that hosts the sessions. Versions: pi-coding-agent 1.5.2, pi-durable 1.5.2, DeepSeek Harness 0.2.2-rc.5.

| | Ollupi | pi (SDK) | pi-durable | DeepSeek Harness |
|---|---|---|---|---|
| Memory per parked session | 14 KB | 90 KB | 64 KB | 147 KB |
| Memory, 2048 sessions running | 398 MB | 777 MB | 925 MB | 1371 MB |
| Turn p50 over alone, 2048 sessions running | +76% | +28% | +58% | +330% |
| 3000 turns at once, quota 256: completed | 3000 | 483 | 527 | 1764 |
| `kill -9` mid-run | Every turn completes; no tool call runs twice | Turns in progress stop | Every turn completes; no tool call runs twice | 980 of 1000 turns end interrupted |
| Background commands, `kill -9` while they run | 200 of 200 results come back | No background calls | No background calls | 0 of 200 come back |

Ollupi takes the least memory, and in the burst it is the only one to finish every turn: it holds the requests beyond the quota in its own queue, while the other three send them all and retry against the quota, and a turn whose retries run out fails. In this v0.18.0 run, its weak point is latency under heavy load: from 1024 sessions it is slower than pi because every step is written before it runs on that store's one SQLite connection (see [Capacity](#capacity)). Most of its 14 KB per parked session belongs to the signed-in users, about 0.56 MB of heap each; the same 2000 sessions under one user take 6.1 KB each. Every number and the method are in the engine repository's `bench/compare/README.md`.

### Capacity

![Sessions running at once and turn time](/images/bench-capacity.svg)

Closed loop: each session starts its next turn as soon as the last ends, 3 turns each; slots and model calls equal the sessions.

| Sessions | Turn p50 | p99 | Model calls/s | CPU (cores) | Resident memory | Waiting for SQLite per turn |
|---|---|---|---|---|---|---|
| 512 | 17.4 s | 21.6 s | 74 | 0.64 | 129 MB | 0.2 s |
| 1024 | 18.4 s | 24.6 s | 137 | 1.23 | 215 MB | 1.4 s |
| 1536 | 17.8 s | 22.4 s | 215 | 1.64 | 308 MB | 0.8 s |
| 2048 | 21.5 s | 27.1 s | 236 | 1.77 | 368 MB | 4.2 s |
| 3072 | 32.0 s | 43.8 s | 241 | 1.88 | 456 MB | 14.2 s |
| 4096 | 48.2 s | 69.8 s | 216 | 1.84 | 531 MB | 29.8 s |

For the measured v0.18.0 build, the bottleneck is the database: its store keeps one SQLite connection (`pkg/sqlitedb`), and a turn makes 126 reads and 44 writes on it; a longer history makes it worse (see [Long run](#long-run)). Above 1536 sessions, the time a turn loses against running alone is nearly all time spent waiting for that connection (the two lines on the right coincide). CPU stays under 2 cores and memory far from any limit. An active session takes about 112 KB (the slope of resident memory from 512 to 4096 sessions), and a turn about 14 KB of disk.

### Memory

50,000 sessions parked waiting on their user: 34 MB of resident memory (10 MB of heap) and 341 MB of database, about 7 KB each; the process idles at 0.1 ms of CPU a second, and turns run beside them take 5.10 s for 5 s of model latency. The control is one Ollupi process per session, the per-agent isolation Ollupi replaces: 17.7 MB a process, before any container.

### Burst

3000 turns submitted at once, with 512 slots and the connection and the provider both at 256 requests. Ollupi holds the requests beyond the quota in its own queue: requests in flight peak at exactly 256, the provider answers no 429, no turn fails, and all complete in 182.9 s, where the quota allows 175.8 s. Harnesses that do not limit their requests send them all and retry against the quota; see the [comparison](#comparison).

### Background calls

![A long command in the background or in its turn](/images/bench-background.svg)

256 sessions, spread over 64 users, each run one turn with a 30 s tool call; 32 slots, and at most 32 commands at a time either way. Every second a new session sends a turn that takes 5 s alone. With the commands in the background, the new session's first model request waits 10 ms at p50 and its turn takes 5.1 s; with the commands in their turns, the long turns hold all 32 slots, and the new session waits 144 s and its turn takes 149 s. The 256 commands finish in about the same time either way: 243 s and 257 s, where 32 at a time allow 240 s.

### Recovery

![Recovery after kill -9, and waking idle sessions](/images/bench-recovery.svg)

500 sessions run tool calls, questions to the user, subagents and background calls (model 200 ms, tools 300 ms), killed with `kill -9` 30 times at random: all 600 turns complete, no tool call runs twice, and none of the 110 calls cut off is run again; all 100 background calls report back, 58 of them that they were cut off. A restart takes 29 ms at p50. With a 1.5 s lease and a standby waiting on the shard, 8 kills: all 480 turns complete, and the standby takes over in 1.3 s at p50.

A restart with 10,000 sessions waiting and 500 running is ready in 8 ms and has every running turn's model request out again within 346 ms. Waking an idle session takes 3.7 ms with 10 turns of history, 8.6 ms with 100 and 89 ms with 1000.

### Users

![A per-user slot limit](/images/bench-users.svg)

One shard with 512 slots; 32 users keep 8 sessions busy each and one user keeps 1024 busy, each on a key of their own. With no per-user limit, the heavy user takes every slot and the others' turns wait 206 s at p50. With `UserSlots` at 64, the others wait 8 ms and their turns take 17.1 s, as alone. When the heavy user's key is over its quota at the provider, its 7,389 429s and 148 failed turns stay its own; the others get no 429.

### Shards

The same 4096 sessions, 64 to a user, spread over 1, 2 and 4 shards. Each shard is a `bench serve` process with a database of its own; clients reach them over the protocol through a router, which sends user N to shard N modulo their number. One more step reaches a single shard straight, without the router. Every process runs on the one test machine.

| | 1 shard, straight | 1 shard | 2 shards | 4 shards |
|---|---|---|---|---|
| Turns per second | 89.0 | 84.9 | 116.3 | 144.4 |
| Turn p50 | 37.2 s | 37.1 s | 28.1 s | 22.9 s |
| Turn p99 | 58.9 s | 61.7 s | 39.3 s | 29.6 s |
| CPU, shards (cores) | 2.13 | 1.94 | 3.42 | 4.81 |
| CPU, all processes (cores) | 2.31 | 2.15 | 3.80 | 5.34 |

No turn fails. More shards run more turns: 1.37 times as many on 2 shards and 1.70 times on 4, against 241 a second if every turn took its 17 s alone. In this historical build, each shard has its own single SQLite connection, so the measured connection wait is split among them. Past 2 shards the gain falls off because the machine runs out: at 4 shards all processes together use 5.3 cores, and the M1 has 4 performance cores beside 4 efficiency cores. Whether throughput grows in proportion on shards of their own machines is not measured. The router adds no measurable time (p50 37.1 s against 37.2 s straight) and uses 0.04–0.11 cores and 18 MB.

An earlier run of the same experiment (`shards-previous.txt`, without the CPU totals) gave 87.3, 87.8, 127.4 and 128.2 turns a second: the steps at 2 and 4 shards differ from this run by up to 12%.

### Faults and long tail

1024 sessions with 5% of model requests answered 500 and other clients of the account holding up to 256 of the quota: no turn fails, and p99 is 25.0 s against 24.6 s without faults. 1536 sessions with log-normal model latency (median 5 s, σ = 0.6): no turn fails, p50 20.2 s, p99 43.1 s.

### Commands in a sandbox

1024 sessions whose tool calls each run `sleep 1` through `run_command`, up to 1024 processes at a time on 8 cores. With full access (no sandbox), turn p50 is 34.1 s; in the macOS sandbox (workspace write), 104.1 s, with 563 ms of CPU per turn spent starting sandboxed processes. The fake tool takes 18.4 s.

### Mixed load and subagents

256 sessions send turns, 20% of them handed to subagents, while 1000 scheduled jobs come due at once: off the peak, a user's turn waits 8 ms at p50 and 3.2 s at p99 for its first model request; the peak drains in 56.9 s; no turn fails, and the Jain fairness index of turn time across sessions is 0.975. 64 turns each spawning 8 subagents on 32 slots: all 576 turns complete in 1.19 times the floor, and every parent waiting on its subagents gives up its slot.

### Long run

![Turn time and memory over a long run](/images/bench-soak.svg)

256 sessions send turns back to back for 8 minutes, with 1 s model calls and 0.2 s tool calls (3.4 s alone). After 10 turns a session is replaced by a new one, so each turn's work stays the same and only time goes by. Over 32,982 turns, turn p50 stays between 3.5 and 3.8 s, resident memory between 100 and 124 MB, goroutines between 854 and 1060, the WAL at 4.1 MB, and GC pause p99 within 0.16 ms.

`soak-history` runs the same load without replacing sessions, so each turn carries a longer history than the last: from 8 to 55 turns of history, turn p50 goes from 3.6 s to 15.7 s, of which 12.2 s is waiting for the database connection. A turn re-reads its history, and its reads and writes queue on the same connection as every other turn's.

### Connections

Idle client connections, one user each. Each adds about 50 KB of resident memory, 4 goroutines and one file descriptor to the shard, and 0.008 ms of CPU a second for pings; 8000 take 421 MB. Through a router, each adds 27–43 KB, 4 goroutines and 2 descriptors to the router. After the shard is killed and started again, 8000 clients reconnecting as the protocol says are all back in 83 s, and 4000 through a router in 44 s. The clients run on the same machine as the shard, so its limits on descriptors and ephemeral ports stop the test at 8000.

### What these numbers do not show

| To know | Why these numbers cannot say |
|---|---|
| Capacity with a real model | The simulated model has no time to first token, no token-based queueing and no provider rate windows |
| Real tool times | Except for the sandbox commands, the tools are fake tools of fixed duration |
| Scaling over machines | Every process of the shards experiment runs on one machine, which runs out first at 4 shards |
| Spread | Each experiment ran once; there are no error bars |
| Other machines | Measured on one M1 only |

## Reproducing

From the engine repository's root:

```bash
bench/run.sh                     # every Go experiment, about 2 hours
bench/run.sh -l                  # list the experiments and their commands
bench/run.sh steady-1024 crash   # only these
bench/compare/run-all.sh         # the comparison with pi and DeepSeek Harness
```

run.sh runs one experiment at a time; before each, it waits until Docker Desktop is not running, the lid is open, the CPU is at least 60% idle and no comparison is running, and it throws away a run the machine slept through. Each result is written to `bench/results/<experiment>.txt`, headed by the command, the commit, the time and the machine. Setting up the comparison is in `bench/compare/README.md`. `go test -tags sqlite_fts5 ./bench` runs each experiment at a size that ends in seconds and checks what it exists to show, without measuring.

## Code

| Path | Role |
|---|---|
| `bench/README.md` | Method, every result, commands |
| `bench/run.sh` | Runs the experiments by the measuring rules and heads each output |
| `bench/main.go`, `bench/burst.go` | Entry point, `parked`, the simulated model and provider, the fake tool |
| `bench/*.go` | The other experiments, one file each (`steady.go`, `background.go`, `crash.go`, `users.go`, `conns.go` and so on) |
| `bench/serve.go` | Runs a shard as a process of its own, for the comparison to drive over the protocol |
| `bench/compare/` | The comparison with pi and DeepSeek Harness |
| `bench/results/`, `bench/compare/results/` | Raw output |
| `docs/images/figures.py` | The figures on this page |
