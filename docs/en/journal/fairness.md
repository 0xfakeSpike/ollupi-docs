# Each user has a model quota. Why the four-minute wait?

November 5 to December 5, 2026 · Multi-user scheduling

One user keeps 1,024 sessions busy. Another 32 users each keep eight busy. Each has a separate model key. Even with zero HTTP 429 responses, an ordinary request can take minutes to reach the model.

## Separate keys still share slots

Suppose the heavy user occupies all 512 conversation slots. Its key permits only 32 concurrent model calls. The remaining conversations may be waiting for permits, using tools or processing state. Other users can have idle keys and still have no way into the execution pool.

[Per-connection model limits on October 25](https://github.com/0xfakeSpike/ollupi/commit/52faf5a61fac04e9807338d9921bd3b04c513868) addressed provider concurrency. [Per-user slots on November 5](https://github.com/0xfakeSpike/ollupi/commit/1ff86373ae1083e22e6db15e7395681304b4db8d) addressed how much of the runtime a single account can occupy. They need separate tuning.

## A subtle query bug to avoid

Checking limits only at launch would let an already saturated user fill an entire page of candidates. Discard the page and idle slots may never see eligible work further back.

1. The [scheduler](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/schedule/schedule.go) counts free slots and full users under a lock, then unlocks for the query.
2. The [SQLite query](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/conversations.go) excludes full users before `LIMIT`. Top-level conversations precede children, ordered by readiness within each group. The query includes headroom for currently running jobs that may still appear runnable.
3. Under the lock again, it checks duplicate jobs, total occupancy and user capacity for each candidate. Earlier admissions in this very batch can exhaust a user’s share. Completion returns a slot and wakes the scheduler.

A cap gives no fixed reservation or bound on waiting time.

## Account for both groups

The [workload driver](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/bench/users.go) tracks submission and first arrival at the simulated provider. The difference includes internal queueing. Model response time is separate.

| v0.35.19 | [Shared 512](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/users.txt) | [64 per user](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/users-slots.txt) |
|---|---:|---:|
| Other users’ wait P50 | 254,346 ms | 8 ms |
| Other users’ wait P99 | 403,082 ms | 1,021 ms |
| Other users’ full turn P50 | 271.7 s | 17.1 s |
| Heavy user’s wait P50 | 248,044 ms | 308,279 ms |
| Other users’ turns | 257 | 2,821 |

**The wait moved.** A cap of 64 also constrains the heavy account when alone and can leave capacity idle. Track wait by user alongside total utilization.

December 5, 2026. Eight-core Apple M1, 16 GiB. Simulated models and tools, one run per setting. Each run submitted work for three minutes, then drained. Each conversation started another turn only on completion, so counts change with latency. The test uses `ClientFor` for separate clients. Default shared connections may still introduce contention.

## Verify

A [third run](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/users-limit.txt) allowed 64 concurrent heavy calls against a provider limit of 32. That user saw 7,303 HTTP 429 responses and all other users combined saw zero. The result depends on separate keys. [Run a smaller experiment](/app/experiment) and review [capacity limits](/integrate/capacity).

At engine v0.35.39 the [regression test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/bench/bench_test.go) exercises shared, capped and rejected loads. It checks the other users for zero failed turns and 429s, without asserting fixed latency.

```sh
go test -tags sqlite_fts5 ./bench -run '^TestUsers$' -count=1 -v
```
