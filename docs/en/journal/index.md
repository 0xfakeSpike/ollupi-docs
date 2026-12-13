# Engineering journal

Ollupi explores how a finite pool of servers and model permits can support agent conversations that outlive a process. These notes follow the Go runtime, SQLite store, multi-user scheduling, shard ownership and applications through code and tests.

## Three design decisions

**[Each user has a quota. Why the four-minute wait?](/journal/fairness)**<br>
A model request can block another account before it even leaves the host. Trace candidate selection, lock-time checks and a 33-user experiment.

**[Can a former shard owner still write?](/journal/takeover)**<br>
A process stalls through its lease. Separate lease expiry, database fencing and unknown external outcomes to see what takeover actually guarantees.

**[Can one writer outpace a slow subscriber?](/journal/ordering)**<br>
The commit is visible before the write call returns. Two queues, one dispatcher and a deliberately stalled test explain why.

[Run a local experiment](/app/experiment) · [All measurements](/benchmarks/) · [Implementation notes](/journal/library)

## December 2026 · Conversations and applications

**Dec 13 · [Read the project before routing work](/journal/routing)**<br>
Three repositories have similar names. How can Super Agent read today’s project boundaries without treating README text as instructions? Follow a handoff from Desktop to a linked to-do.

**Dec 12 · [Did that message get through?](/journal/submission)**<br>
Empty conversations and duplicate submissions share a boundary. Follow a click across Desktop and the engine.

**Dec 12 · [Protecting fresh attachments](/journal/context)**<br>
Several changes narrow the part of history a summary can replace. The tricky case is a message arriving during summarization.

**Dec 12 · [A memory worth keeping](/journal/memory)**<br>
Reserve room for preferences, keep local decisions in their project and protect manual edits from late background results.

## December 2026 · Inspecting results

- **Dec 9** · [Experimental replay](https://github.com/0xfakeSpike/ollupi/commit/e820a2219fdc9aee829ce2c9a4f09f50441fecc1) records a starting commit and evaluates candidate lessons separately. That commit cannot reconstruct uncommitted file contents. [Open questions](/roadmap)
- **Dec 7** · [Record model inputs in segments](https://github.com/0xfakeSpike/ollupi/commit/380d45fa92bf1333ab9ceeea739db29630d8145c). Seeing a message in the UI does not establish that it reached this call. [Inspect a trace](/engine/traces)
- **Dec 5** · [Archive 27 native measurements](https://github.com/0xfakeSpike/ollupi/commit/6a9c074e127139bbe4fe27f6d122465dda15359d). Two closer looks explore [uncertain outcomes after restart](/journal/recovery) and [giving slow tools a separate queue](/journal/slots).

## October and November 2026 · Keeping work alive

- **Nov 29** · Desktop [starts a service on the Mac](https://github.com/0xfakeSpike/ollupi-desktop/commit/ea78198eb3ef9c5f071384b8ba25686d2e469675) and [keeps the browser on the device](https://github.com/0xfakeSpike/ollupi-desktop/commit/23de4140a6bfcce1a45ead1bb6bcf2f8bc75c6f9). Closing the window, quitting and losing a remote connection now have distinct consequences.
- **Nov 24** · The store gains [a read pool and one writer](https://github.com/0xfakeSpike/ollupi/commit/00fd45a3dfed9db8551dd8c370395c48e5407dbd), then [queued writes and events](https://github.com/0xfakeSpike/ollupi/commit/d1211d18dffdbcc84a626365f8d27c55042aa8d7) to move notification waits outside a lock.
- **Nov 17–19** · [Runnable conversations share finite slots](https://github.com/0xfakeSpike/ollupi/commit/82081ecf07d7d5185910eff44179c19b4b03f6db), [schedules deliver messages](https://github.com/0xfakeSpike/ollupi/commit/ebff4fb7c329d74f68e8c10ef12d39e684f32b28) and [slow tools can work in the background](https://github.com/0xfakeSpike/ollupi/commit/a623cb0c0492da30ad07ab6d67037c83c6dd3336). Together these choices determine what resources waiting work occupies.
- **Nov 5–17** · [Per-user slot limits](/journal/fairness) and [shard fencing](/journal/takeover) determine who gets execution capacity and who may commit.
- **Oct 17** · [The first Go runtime](https://github.com/0xfakeSpike/ollupi/commit/acfb8e4f1d8f0d608608d5f6711c6e1dd7a50e20). Explore the [implementation today](/journal/library).

[Essays](/articles/) · [All benchmarks](/benchmarks/) · [Open questions](/roadmap)
