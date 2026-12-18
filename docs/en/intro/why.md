# Why pool agents?

Suppose 1,000 conversations become runnable on a shard with 32 slots. Ollupi runs at most 32 at a time. The rest queue in SQLite. More conversations require more storage, but each queued agent can wait without a dedicated running container.

**User conversations, subagents and scheduled tasks share one execution pool.** Events wake the scheduler, which queries runnable work and starts goroutines as slots open. When a conversation waits for approval or a child’s report, its goroutine exits and another conversation can use the slot.

## Follow a task through an approval

1. **Submit.** The engine appends input to the conversation log and updates readiness in one transaction. If the process exits before notification, a startup scan can still find the committed work.
2. **Run.** The scheduler checks global and per-user occupancy. Once admitted, the runner reads the conversation state and determines the next action.
3. **Wait.** A tool needs approval. The engine records the request and releases the conversation slot. The pending decision can outlive deployments and process restarts.
4. **Resume.** The decision enters the log. When the conversation is runnable again, it can obtain another slot. The engine proceeds with the action or skips it according to the decision.

[Execution model](/engine/execution) · [Conversation log and recovery](/engine/persistence)

## Test the idea with a parallel review

A parent agent delegates reviews of eight projects to eight children. Suppose this account can hold four conversation slots. If every parent kept its slot while waiting for reports, four such requests could exhaust the account’s capacity and leave no room for their own children.

In Ollupi each child has a conversation. Once a parent has answered and enters the report wait, its runner returns. Children can use the released capacity. A report lands back in the parent conversation and scheduling follows its state. A scheduled task likewise delivers a message when due.

![Model calls, tools, children and waits within a conversation](./why-fig-3-lifecycle.svg)

In the [v0.35.19 multi-user experiment](/journal/fairness), waiting for approval released a slot while queueing for a model permit held one. In [development snapshot `d1f258b`](/benchmarks/#shared-window), sessions waiting for a model release their slots but still count toward a shared session limit.

## Three independent limits

The table describes resource allocation in the v0.35.19 experiments.

| Resource | Limit | Who waits under load? |
|---|---|---|
| Conversation slots | Active conversations per shard and per user | Other runnable conversations remain in the database |
| Model permits | Concurrent calls through one model client | Conversations that already hold slots can queue for a permit |
| Background tool slots | Total and per-user jobs in a separate pool | Eligible calls moved to the background queue independently |

A separate queue makes the biggest difference to incoming requests. In a [32-slot experiment](/journal/slots), 256 simulated tool calls each took 30 seconds. Background execution reduced total batch time from 257.4 s to 243.1 s. Median time from submission to the first request reaching the simulated model fell from **144.5 s to 16 ms**. A new session still took a median of 5.1 s to finish the turn.

In the [development snapshot’s slow tool test](/benchmarks/#stress-cases), foreground and background calls shared 100 tool slots. With simulated calls of 1.5 s each, median waits to the first request were 17 and 16 ms respectively.

Files and commands need a different boundary. The loop shares a process. Tools execute through the sandbox for the selected environment. Approval decides whether a call may proceed. The sandbox determines what it can reach. Several conversations may share an environment, so match isolation to the trust boundary.

[Capacity planning](/integrate/capacity) · [Sandbox](/engine/sandbox)

## How the runtime decides what comes next

Each conversation has an append-only log. The engine derives the active turn, waiting conditions and next action. Queryable state updates in the same write transaction. Events wake the scheduler. The runnable set can always be read again.

![Scheduling, durable state, sandbox and side effects](./why-fig-4-anatomy.svg)

Normal scheduling and recovery now share a path. This requires understanding steps inside the agent loop. A failed model call, an approval wait and a tool with a missing result require different handling.

Consider submitting a form. The tool records its start before execution and records a result only after the external call. If the process exits between those records, recovery reports an interruption. The caller can check what happened before risking another submission. [Recovery experiment](/journal/recovery)

## Sizing a machine

In the [asynchronous scheduling tests](/benchmarks/#mixed), development snapshot `d1f258b` ran on an Apple M6 with 32 simulated model permits. Raising concurrency from 128 to 512 sessions added about 5.5% throughput while turn P99 rose from 3.5 to 12.8 s. Start sizing with the turn latency users can tolerate.

The three capacity tests below used v0.35.19 on an eight-core Apple M1 with 16 GiB. Each configuration ran once with simulated models and tools.

- **How much waiting state fits?** With 50,000 conversations waiting on users, RSS was 68.3 MiB and database size was 393.8 MiB. Longer histories still cost storage and backup time.
- **How much work advances?** Three simulated model calls (5 s each with ±2 s jitter) and two 1 s tools give a nominal duration of 17 s. Slots and model concurrency matched the active session count. At 1,536 sessions, median latency was 17.8 s and throughput reached 71.9 turns/s. At 4,096 sessions, throughput rose to 94 turns/s while median latency climbed to 40.7 s. Size the pool against the latency users can tolerate.
- **What do more shards buy?** In a separate routed test, increasing from one to four shards on one machine raised throughput from 93.5 to 120.1 turns/s. Multi-host scaling remains open.

[Methods and raw output](/benchmarks/) · [Run a keyless experiment](/app/experiment)

## Integration trade-offs

Ollupi implements the agent loop. Hosts choose models, tools, environments and authentication. Teams with custom orchestration requirements should evaluate whether that loop fits their workflow.

A shard uses one SQLite writer and a pool of readers. More shards distribute users. A single hot account still lives on one shard. Takeover requires leases, fencing and access to existing data. Replication, disaster recovery, tenant authentication and resource limits on commands remain deployment responsibilities.

[Engine architecture](/engine/architecture) · [Shard takeover](/journal/takeover) · [Go host](/integrate/embed) · [Applications](/app/clients)
