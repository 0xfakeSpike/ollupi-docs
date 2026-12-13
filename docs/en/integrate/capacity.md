# Capacity planning and concurrency limits

A silent conversation may be waiting for a slot or already holding a slot while queueing for a model permit. Those waits require different adjustments.

## Locate each limit

These library defaults come from [host.New](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/host/host.go) and [model connections](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/pkg/llm/connection.go). Check the configuration your host supplies.

| Setting | Default | Scope |
|---|---:|---|
| `Slots` | 32 | Active conversations in the process, including children and scheduled work |
| `UserSlots` | Same as `Slots` | Conversation slots one user may hold |
| `RunLimit` | 4 hours | One slot occupancy interval. Re-entry after approval starts a new interval |
| `calls` | 4 | Built-in client concurrency, subject to the configured model |
| `TaskSlots` | 32 | Background tools running at once |
| `UserTaskSlots` | 4 | Background jobs running for one user |
| `TaskLimit` | 1 hour | Time for one background task |

## Trade-offs

**Models.** Users share a model connection by default. A custom `ClientFor` can choose clients per account. Reuse each instance for its quota. Fresh instances defeat shared limits. Multiple processes using one key can exceed its quota in aggregate. Also account for request and token limits per minute.

**Conversations.** More slots can overlap model waits and tools. When model permits dominate, more slots just move queues into the process and add memory and database load. `UserSlots` constrains a heavy account but can leave idle capacity when that user is alone. [Multi-user experiment](/journal/fairness)

**Background work.** Move eligible slow calls to the background when they can report independently. Size both limits against sandbox CPU, memory and network capacity. Concurrency caps cannot bound the cost of one command. [Long commands](/journal/slots)

## Retries occupy slots

A conversation already holds a slot when it queues for a model. After acquiring a permit, internal retries can prolong occupancy. If 429s increase, check provider limits and other processes using the same key before raising slots. [Model calls](/engine/models)

## Diagnose a bottleneck

| Observation | Check |
|---|---|
| More runnable conversations than slots | Group non-null `threads.runnable_since` by user. Running conversations are included, so the oldest timestamp alone cannot measure queue time |
| Delays concentrated in one account | Compare occupancy, permits and wait to first model request across users |
| Slower model calls | Compare elapsed `Chat` time with provider latency, throttling and token volume |
| Background backlog | Inspect job limits, command latency and sandbox resources |
| Throughput plateaus | Measure writer, reader pool, history size and model queues. Each shard has a single writer and separate readers |

## Measure before choosing values

Start with real model quotas, [try the five-user lab](/app/experiment) and increase concurrency under representative workloads. Track median and tail waits for both user classes, failures, throughput and peak memory. The v0.35.19 capacity run set slots and simulated provider concurrency to 4,096 for 4,096 sessions. Production sizing needs its own workload.

[Benchmarks](/benchmarks/) · [Operations](/integrate/operations) · [Deployment](/integrate/deploy)
