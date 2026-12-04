# What we measure next

The [published results](/benchmarks/) were measured on v0.18.0, whose store used one SQLite connection. The current engine uses four read connections and one serialized write queue, but has not been measured under the same suite. This page lists what the next round will measure. Each experiment states the question first, so that a result counts whichever way it comes out. The rules are `bench/README.md`'s: run with `bench/run.sh`, one experiment at a time, on an idle machine; raw output stays in `bench/results/`, and every number on the site can be traced there.

| # | Experiment | Question | Status |
|---|---|---|---|
| 1 | Current store remeasurement | In v0.18.0, capacity and the long run slowed while waiting for one SQLite connection. With today's four-reader pool and serialized write queue, where is the knee, what waits now, and how do the results compare under the same load? | Implementation changed; remeasurement planned |
| 2 | Long history | The capacity table has 3 turns of history per session, and in the long run a turn already takes 15.7 s at 55. With 100 and 1000 turns of history filled in first, how do CPU, memory and latency grow? | Planned |
| 3 | Shards on machines of their own | On one machine, 4 shards run 1.7 times the turns of 1, and the machine runs out first. With each shard on a machine of its own, does throughput grow in proportion? | Planned |
| 4 | Real model sample | Run a small load against a real provider: how far are turn time and the ways turns fail from the simulation? | Planned |
| 5 | Spread | Each experiment ran once. Run the same one five times: how widely do the numbers spread? | Planned |

## How each one is done

**1. Current store remeasurement.** Keep the v0.18.0 outputs as the baseline, then run the unchanged `steady-1536` through `steady-4096` and `soak-history` loads on the current four-reader/single-writer store. Record the same latency, CPU, memory, reads and writes, plus time waiting for a reader and for the write queue if the harness exposes them. Use `-cpuprofile` after the run to identify the new limiting path. Do not claim that the new design moved the knee until raw outputs are published.

**2. Long history.** Give `steady` an option to fill in history first, writing 100 or 1000 turns into each session before the run, and report CPU per turn, resident memory, reads and writes, and p50. `resume` already times waking a session with 10, 100 and 1000 turns of history (3.7, 8.6 and 89 ms).

**3. Shards on machines of their own.** `bench shards` already spreads the same sessions over several shards behind a router, runs the closed loop and reports each process's CPU, but every process runs on one machine. Next, give it an option to use shards already running on other machines (the router's `-shard` already takes any address), put each shard on a machine of its own, report throughput and p99 by the number of shards, and see how close they come to the 241 turns a second the load allows.

**4. Real model sample.** Run a few dozen sessions against a real provider, to see how far the simulation's assumptions (fixed latency with jitter, no time to first token, no token limits) are from reality.

**5. Spread.** run.sh keeps one output per experiment; run the key ones (`steady`, `burst`, `background`, `crash`) five times each, keeping every output, and give the median with the lowest and highest.
