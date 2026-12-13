# Implementation notes

Start with a decision in the [journal](/journal/) and follow the work into the code.

## Follow a request

1. [Engine architecture](/engine/architecture) and the [execution model](/engine/execution) connect messages, scheduling and tools. [Persistence](/engine/persistence) explains recovery.
2. The [hub](/engine/hub) routes work. [Workspaces](/engine/workspace), [approvals](/engine/permissions) and the [sandbox](/engine/sandbox) constrain file access and actions.
3. [Context](/engine/context), [memory](/engine/memory) and [traces](/engine/traces) explain what informed the answer.
4. [Desktop architecture](/desktop/architecture) and [local services](/desktop/sidecar) cover startup, connections and shutdown. The [browser](/desktop/browser) has its own device boundary.

## Under load

[Why pool agents?](/intro/why) explains the motivation. [Benchmarks](/benchmarks/) document workloads and results. Check limits in [capacity](/integrate/capacity), [shards and leases](/engine/sharding), [deployment](/integrate/deploy) and [operations](/integrate/operations).

## Host composition

[Go host](/integrate/embed) · [Extension points](/integrate/extend) · [Configuration](/integrate/config) · [Security](/engine/security)

[Concepts](/intro/concepts) · [Glossary](/reference/glossary) · [Essays](/articles/) · [Open questions](/roadmap)
