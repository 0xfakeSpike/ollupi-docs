# One machine, five users, sixteen slots

Change one variable. Each user has an independent model quota. Limit how many slots one user can occupy and measure when the other four users reach the model.

## Prepare

On macOS or Linux, install Git, a Go toolchain compatible with [go.mod](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/go.mod), CGO and a C compiler. If you already have this version, enter the checkout. The first build may download dependencies.

```sh
git clone --branch v0.35.39 --depth 1 https://github.com/0xfakeSpike/ollupi.git
cd ollupi
go test -tags sqlite_fts5 ./bench -run '^TestParked$' -count=1 -v
```

A passing `TestParked` exercised the scheduler and SQLite with 200 parked sessions alongside eight turns of work. The driver uses temporary directories, a simulated model and local tools. No API key, external sandbox or desktop application is required.

## Compare two caps

Run this in the same shell. One user maintains 64 sessions and four others maintain two each. Each key allows two in-flight requests. The pool has 16 slots. A zero cap inherits the pool limit. The second run caps each user at four.

```sh
for cap in 0 4; do
  go run -tags sqlite_fts5 ./bench users -users 4 -c 2 -heavy 64 \
    -slots 16 -user-slots "$cap" -calls 2 -heavy-calls 2 \
    -latency 80ms -jitter 0s -tool 10ms -d 4s
done
```

`-d 4s` controls submission time. The driver then drains outstanding work. Find `class=others` and `class=heavy` in each run. `wait_p50_ms` measures median time from submission to the first request reaching the simulated provider. `took_p50_s` includes later calls and tools.

## Interpret the output

[One local run](/examples/users-v0.35.39.txt) on December 13, 2026 used an Apple M6, Go 1.27.5 and Ollupi v0.35.39. One run per setting.

| Per-user cap | Other users’ wait P50 | Heavy user’s wait P50 | Other users’ turns |
|---|---:|---:|---:|
| 16 | 5,694 ms | 4,670 ms | 8 |
| 4 | 9 ms | 5,938 ms | 112 |

The heavy account waited longer and other users got earlier service. Each conversation sends again only after completion, so submission counts changed too. Short runs are sensitive to machine load and ordering. Repeat and keep all results.

For a missing `fts5` module, check the build tag and that `go env CGO_ENABLED` prints `1`. A loopback error may indicate that the environment blocks local HTTP test servers.

[Read the scheduler](/journal/fairness) · [Original 33-user test](/benchmarks/) · [Inject a crash](/journal/takeover)
