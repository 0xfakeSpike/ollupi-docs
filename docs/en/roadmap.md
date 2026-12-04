---
pageClass: roadmap
---

# Roadmap

Ollupi is built in public, one step at a time. This page says what is done, what comes next and how each step will be judged finished. Every item has a check that can be run or read; when an item is done, its result goes into the manual or the benchmarks and the item leaves this page.

Last updated 2026-12-04, against engine `v0.35.15`, Desktop `v0.8.19`, and the current macOS runner.

## Where things stand

| Area | State |
|---|---|
| Engine core | Turn queue, slot scheduling, write-before-run persistence and crash recovery; subagents and scheduled tasks are ordinary sessions. State is folded from an append-only session log and changes reach the scheduler, gateway and memory extraction through the feed; see [design decision 26](/reference/decisions). SQLite now uses a pool of four read connections and one serialized write queue. Background tools report back into their turn; the optional [hub](/engine/hub) coordinates projects. The current subagent set is deliberately three roles: **general** acts, **explore** gathers read-only evidence, and **verify** checks completed work without fixing it. Persisted timeline changes use one item shape, and streamed answer/reasoning text uses one `item/delta` notification. |
| Multi-user | One SQLite file is one shard, rows carry the user, a lease lets a standby process take over a shard, and each user has their own slot limit; the engine itself does not know about shards, and the `shard` package runs a process as a shard. The deployment shares one operator-managed model/provider/connection catalog from `deployment.sqlite`; each user selects their own default and learning model in settings. The gateway accepts only users already in the database. Measured on v0.18.0: after `kill -9`, a standby process takes over in 1.3 s; with a per-user slot limit set, one heavy user does not hold up the others; on one machine, 4 shards complete 1.7 times as many turns per second as 1. Not yet measured across several machines. |
| Sandbox | Environments are backed by `sandbox.Provider` implementations. Current deployments can use the independent macOS Seatbelt runner (local or remote, including provider-managed GitHub workspaces), Cloudflare sandboxes, or a host-supplied provider. The runner requires a token and requires TLS off loopback. The engine also ships as a Linux amd64/arm64 container, but that image contains the engine rather than a sandbox backend. Sandbox rules constrain files and network; general command memory and CPU quotas remain roadmap work. |
| Benchmarks | The published suite was measured on v0.18.0 (2026-11-19): 11 questions, compared with pi, pi-durable and DeepSeek Harness under the same load, with raw output in `bench/results/`. All experiments ran once on one 8 GB M1. Its slowdown above 1,536 sessions was attributed to the then-single SQLite connection. That is a historical result, not a measurement of the current four-reader/single-writer design. See [Benchmarks](/benchmarks/). |
| Evaluation | The engine repository's `eval/` runs the engine with real models on Terminal-Bench 2.0 tasks (through Harbor, in Docker) and compares two versions, to find what to change and to judge whether a change helped. The tasks are split into a 10-task smoke subset and a held-out subset kept for checking; so far only the smoke subset has been run, most recently on 2026-11-09, before the rebuild around the session log; no scores are published. |
| Desktop app | Desktop `v0.8.19` is an Electron client and orchestrator. It connects only to Ollupi servers; “Start on this Mac” launches the bundled engine and Mac runner as separate processes, while remote connections use the selected server. Browser capabilities are registered with the engine as device tools. |

## Next

### 1. Benchmarks, next round

The published numbers were measured on v0.18.0 and leave five questions unanswered. The current store has replaced that version's single shared SQLite connection with a read pool and serialized write queue, but no new benchmark result is claimed until the suite is rerun. The other open questions remain: hundreds or thousands of turns of history, shards across machines, simulated versus real model providers, and variance across repeated runs. The experiments and their progress are on [What we measure next](/benchmarks/plan).

Done when: each of the five experiments on that page has a published result measured by `bench/run.sh`, whatever it shows.

### 2. Self-improvement from execution traces (RSI)

The engine appends every step to the session's log before it runs: model output, reasoning, tool calls, approvals, questions and answers, subagent reports, token use. Today that log is used to carry on after a crash, for the timeline in the interface, for extracting long-term memory and for usage statistics. The next step is to use it to evaluate the agent and then, in turn, to improve the agent, forming a recursive improvement loop.

The plan has three stages, each usable on its own:

1. **Traces as data.** Export runs in a stable, documented format, redacted before export, so programs outside the engine can read them.
2. **Evaluation.** Replay or re-run recorded tasks with a changed prompt, skill set, memory or model, and score the outcome. A change that scores worse does not ship. `eval/` can already compare two versions on Terminal-Bench tasks, but those are public tasks; it cannot yet re-run tasks recorded from real use.
3. **Improvement loop.** Let the agent propose changes to its own prompt, skills and memory from its own traces, and accept only those that pass stage 2.

Done when, for each stage: (1) exported traces can be imported back unchanged; (2) one evaluation run tells two prompt versions apart on real tasks recorded in the desktop app; (3) at least one change proposed by the agent itself is accepted, with its before-and-after scores published.

### 3. Reliability evidence from real use

The desktop app runs the same engine every day, which is evidence a benchmark cannot give. From its own database, on the local machine, it will build a summary that contains no conversation content: turns run, failures, interruptions and recoveries, queue waits, retries. Reports from the author's own use will then be published at regular intervals.

Done when: the app can export this summary, and the first monthly report is published on this site.

### 4. Observability

A framework meant for cloud providers needs metrics, not only logs. The engine will expose queue length, slot use, per-user waits, lease state and model-call retries through a hook that a host can wire to its own metrics system.

Done when: the benchmark experiments read their numbers from these hooks instead of relying on bench-only code.

### 5. A turnkey multi-host deployment

Several deployment pieces are now runnable: `ollupi serve`, the Linux amd64/arm64 engine image, a standalone Mac runner, and built-in Mac and Cloudflare providers. What is still missing is one documented topology that brings up a gateway, router and multiple shards across hosts with its execution provider and operational settings wired together.

Done when: one command starts it, and the multi-shard benchmark runs on it.

### 6. Memory and CPU limits for commands

Slots limit how many sessions run at once, the tool pool's cap limits how many background tool calls run at once, and the model connection quota limits how many model requests are in flight at once; none of them governs the commands themselves. A session holding a slot can run a command that uses up the memory or CPU and crowds out other sessions on the same machine. So today the claim can only be "no more sessions run at once than the limit", not "the resources agents use stay within the limit", and the second is the point of putting agents in a pool; see [Why Ollupi](/intro/why).

The plan is to let the host set memory and CPU limits on commands: one for each command, plus one for the total of all of a user's commands. A command that goes over is ended, and the result goes to the model as a failure. The limits are enforced by the `sandbox.Box` implementation: cloud sandboxes run in containers and can use the containers' own limits; the mechanism for macOS on the local machine still needs research.

Done when: a benchmark experiment has sessions run commands that exceed the limits, the commands are ended, the model receives a failure result, and the turn times of other sessions on the same shard are unaffected, with the result published.

## Desktop app

The desktop app keeps its detailed, independently changing work in the [desktop backlog](/zh/reference/backlog) (Chinese). This engine roadmap does not duplicate that list.

## Writing

Articles are about problems of agents themselves, such as how they are deployed and who uses them. They are listed under [Articles](/articles/). The manual is written in Chinese first and then translated into English page by page: an English page not yet translated links to the Chinese version, and an English page that lags behind the Chinese one says so at the top.
