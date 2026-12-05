# Roadmap

These are planned changes and the criteria for completing them.

## 1. Next benchmark runs {#benchmark-plan}

Extend the [single-machine measurements](/benchmarks/) with read-pool and write-queue timing, prefilled long histories, shards on separate machines, a real-provider sample and repeated runs. Publish the workload, machine configuration and results for each experiment.

## 2. Self-improvement from execution traces (RSI)

The engine appends every step to the session's log before it runs: model output, reasoning, tool calls, approvals, questions and answers, subagent reports, token use. Today that log is used to carry on after a crash, for the timeline in the interface, for extracting long-term memory and for usage statistics. The next step is to use it to evaluate the agent and then, in turn, to improve the agent, forming a recursive improvement loop.

The plan has three stages, each usable on its own:

1. **Traces as data.** Export runs in a stable, documented format, redacted before export, so programs outside the engine can read them.
2. **Evaluation.** Replay or re-run recorded tasks with a changed prompt, skill set, memory or model, and score the outcome. A change that scores worse does not ship. `eval/` can already compare two versions on Terminal-Bench tasks, but those are public tasks; it cannot yet re-run tasks recorded from real use.
3. **Improvement loop.** Let the agent propose changes to its own prompt, skills and memory from its own traces, and accept only those that pass stage 2.

Done when, for each stage: (1) exported traces can be imported back unchanged; (2) one evaluation run tells two prompt versions apart on real tasks recorded in the desktop app; (3) at least one change proposed by the agent itself is accepted, with its before-and-after scores published.

## 3. Reliability evidence from real use

The desktop app runs the same engine every day, which is evidence a benchmark cannot give. From its own database, on the local machine, it will build a summary that contains no conversation content: turns run, failures, interruptions and recoveries, queue waits, retries. Reports from the author's own use will then be published at regular intervals.

Done when: the app can export this summary, and the first monthly report is published on this site.

## 4. Observability

A framework meant for cloud providers needs metrics, not only logs. The engine will expose queue length, slot use, per-user waits, lease state and model-call retries through a hook that a host can wire to its own metrics system.

Done when: the benchmark experiments read their numbers from these hooks instead of relying on bench-only code.

## 5. A turnkey multi-host deployment

Several deployment pieces are now runnable: `ollupi serve`, the Linux amd64/arm64 engine image, a standalone Mac runner, and built-in Mac and Cloudflare providers. What is still missing is one documented topology that brings up a gateway, router and multiple shards across hosts with its execution provider and operational settings wired together.

Done when: one command starts it, and the multi-shard benchmark runs on it.

## 6. Memory and CPU limits for commands

Slots limit how many sessions run at once, the tool pool's cap limits how many background tool calls run at once, and the model connection quota limits how many model requests are in flight at once; none of them governs the commands themselves. A session holding a slot can run a command that uses up the memory or CPU and crowds out other sessions on the same machine. So today the claim can only be "no more sessions run at once than the limit", not "the resources agents use stay within the limit", and the second is the point of putting agents in a pool; see [Why Ollupi](/intro/why).

The plan is to let the host set memory and CPU limits on commands: one for each command, plus one for the total of all of a user's commands. A command that goes over is ended, and the result goes to the model as a failure. The limits are enforced by the `sandbox.Box` implementation: cloud sandboxes run in containers and can use the containers' own limits; the mechanism for macOS on the local machine still needs research.

Done when: a benchmark experiment has sessions run commands that exceed the limits, the commands are ended, the model receives a failure result, and the turn times of other sessions on the same shard are unaffected, with the result published.

## Client proposals {#client-plans}

- **Branch from an earlier message.** Create a conversation from a selected message and show where it branched. The interface should explain that file edits and external actions already performed remain in effect.
- **Installation and updates.** Add Apple notarization to the macOS release process. Linux and Windows desktop targets would need installable packages and an update path for each platform.
- **Mobile.** A separate client could use the gateway protocol to connect to an existing deployment.
