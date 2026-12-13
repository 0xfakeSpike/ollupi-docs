# Why pool agents?

Two quantities grow at different rates in a cloud service. One is the number of conversations people keep. The other is the amount of work that can run right now. Leave for a meeting before approving an action or attach a file tomorrow, and the first can far exceed the second.

**Durable records determine how long a conversation lives. Runnable work determines when it gets execution capacity.** One Go process serves many users on a shard. A task spanning days becomes a series of runnable intervals.

## Test the idea with a parallel review

A parent agent delegates reviews of eight projects to eight children. Suppose this account can hold four conversation slots. If every parent kept its slot while waiting for reports, four such requests could exhaust the account’s capacity and leave no room for their own children.

In Ollupi each child has a conversation. Once a parent has answered and enters the report wait, its runner returns. Children can use the released capacity. A report lands back in the parent conversation and scheduling follows its state. A scheduled task likewise delivers a message when due.

![Model calls, tools, children and waits within a conversation](./why-fig-3-lifecycle.svg)

**Waiting for approval** can release a slot. **Queueing for a model permit** still holds one. Limiting only model requests can leave an entire service waiting behind one user. The [multi-user experiment](/journal/fairness) measures this effect.

## Three independent limits

| Resource | Limit | Who waits under load? |
|---|---|---|
| Conversation slots | Active conversations per shard and per user | Other runnable conversations remain in the database |
| Model permits | Concurrent calls through one model client | Conversations that already hold slots can queue for a permit |
| Background tool slots | Total and per-user jobs in a separate pool | Eligible calls moved to the background queue independently |

Files and commands need a different boundary. The loop shares a process. Tools execute through the sandbox for the selected environment. Approval decides whether a call may proceed. The sandbox determines what it can reach. Several conversations may share an environment, so match isolation to the trust boundary.

[Capacity planning](/integrate/capacity) · [Long command latency](/journal/slots) · [Sandbox](/engine/sandbox)

## How the runtime decides what comes next

Each conversation has an append-only log. The engine derives the active turn, waiting conditions and next action. Queryable state updates in the same write transaction. Events wake the scheduler. The runnable set can always be read again.

![Scheduling, durable state, sandbox and side effects](./why-fig-4-anatomy.svg)

Normal scheduling and recovery now share a path. This requires understanding steps inside the agent loop. A failed model call, an approval wait and a tool with a missing result require different handling.

Consider submitting a form. The tool records its start before execution and records a result only after the external call. If the process exits between those records, recovery reports an interruption. The caller can check what happened before risking another submission. [Recovery experiment](/journal/recovery)

## Sizing a machine

Three distinct capacity questions, each measured once on v0.35.19 with simulated models and tools on an eight-core Apple M1 with 16 GiB.

- **How much waiting state fits?** With 50,000 conversations waiting on users, RSS was 68.3 MiB and database size was 393.8 MiB. Longer histories still cost storage and backup time.
- **How much work advances?** With slots and model concurrency both set to 4,096, each of 4,096 sessions completed three turns. Throughput reached 94 turns/s with a 48 s P99 against a nominal 17 s turn.
- **What do more shards buy?** In a separate routed test, increasing from one to four shards on one machine raised throughput from 93.5 to 120.1 turns/s. Multi-host scaling remains open.

[Methods and raw output](/benchmarks/) · [Run a keyless experiment](/app/experiment)

## Integration trade-offs

Ollupi implements the agent loop. Hosts choose models, tools, environments and authentication. Teams with custom orchestration requirements should evaluate whether that loop fits their workflow.

A shard uses one SQLite writer and a pool of readers. More shards distribute users. A single hot account still lives on one shard. Takeover requires leases, fencing and access to existing data. Replication, disaster recovery, tenant authentication and resource limits on commands remain deployment responsibilities.

[Engine architecture](/engine/architecture) · [Shard takeover](/journal/takeover) · [Go host](/integrate/embed) · [Applications](/app/clients)
