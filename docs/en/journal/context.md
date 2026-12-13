# Protecting fresh attachments

December 12, 2026 · Model input and conversation history

Upload a spreadsheet late in a long conversation, then add “compare only the last two columns.” Protect just the last message during compaction and the instruction loses its evidence. **The latest message and all unread input are different sets.**

## Four changes, four constraints

1. [Load tools on demand](https://github.com/0xfakeSpike/ollupi/commit/a57b46c7440fbcc922711f788133613f7397892a). Offer core tools first. Rare definitions can cost another discovery round trip, but leave more room for work.
2. [Keep recent turns verbatim](https://github.com/0xfakeSpike/ollupi/commit/bf748adfb4ea12dc10999a695c0e00b239f3e871). Summarize a continuous older span so recent values and filenames can remain exact.
3. [Protect unread input](https://github.com/0xfakeSpike/ollupi/commit/cb007b7e1ed379ae21f97112c9306d3cb65a4dce). One turn may contain many exchanges. Even in a long turn the unread file and follow-up must travel together.
4. [Defer low-value compaction](https://github.com/0xfakeSpike/ollupi/commit/340aa6c1111bfd2de7868a53b5985aa3a47fe0a9). Shorten old tool output first. Above 80% occupancy, routine compaction can still wait if replaceable history occupies less than 10% of the budget. Exceeding the hard limit changes the rule.

## Two orderings

The next request can arrive while the previous answer is being generated. The log records arrivals. Model input groups entries by turn. “Summarized through sequence 80” could accidentally discard a queued request with a lower number.

A checkpoint identifies the covered endpoint. Replay locates it in transcript order. Input arriving during summarization also needs to reach the assistant. Compare [request segments](/engine/traces) with the [window rules](/engine/context).

There is a genuine failure case. If the new attachment alone will not fit, summarizing more history cannot help. The user needs to split the material.

## Three regression cases

[Window tests](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/prompt/compaction_test.go) combine an old checkpoint, a file and a follow-up, and exercise reordered entries. A [runtime test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/run/run_test.go) delivers new input during compaction and checks that it reaches the agent.

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./prompt ./run -count=1 -run '^(TestFollowUpAndAnOldCheckpointDoNotDisplaceAFreshFile|TestCheckpointBoundaryUsesTranscriptOrder|TestInputArrivingDuringCompactionReachesAgent)$' -v
```

[Back to the timeline](/journal/)
