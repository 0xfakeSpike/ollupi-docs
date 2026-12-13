# When a restart must leave work alone

December 5, 2026 · Crash recovery experiment

A tool submits a form and the process exits before recording the result. “Started” cannot tell us whether the form arrived. Replaying every call risks duplication. Assuming success risks missing work.

## Represent the unknown

The engine records a start, executes the call and appends a result. On restart it rebuilds from the [conversation log](/engine/persistence). Calls that started without a recorded result are reported as cut off. Background work must return that outcome to the originating turn too.

The conversation can proceed with an explicit question to investigate. Inspect the disk for a file write or check the destination system for a form receipt. A finished turn alone cannot establish external success.

## Kill the process 30 times

The [archive commit](https://github.com/0xfakeSpike/ollupi/commit/6a9c074e127139bbe4fe27f6d122465dda15359d) includes [raw output](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash.txt) for v0.35.19. One run used simulated models and tools on an eight-core Apple M1 with 16 GiB.

| Observation | Result |
|---|---|
| 500 conversations, 30 kills | 600 completed turns, zero open turns or items |
| 700 tool runs | 124 calls cut off, zero calls run twice |
| 100 background calls | All 100 reported back, 67 reported a cutoff |
| Restart time | Median 29 ms, maximum 39 ms |

The second row matters. Representing unknown outcomes explicitly removes the need to fill gaps by repeating an action. One simulated run cannot establish exactly-once execution in arbitrary external systems.

## Check the rule today

The [recovery test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/run/run_test.go) sets up a background task started by an earlier process and checks the cutoff report. The command below verifies that rule. The historical fault injection run lives with the [benchmarks](/benchmarks/).

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./run -count=1 -run '^(TestATaskAnEarlierProcessStartedIsReportedCutOff)$' -v
```

[Back to the timeline](/journal/)
