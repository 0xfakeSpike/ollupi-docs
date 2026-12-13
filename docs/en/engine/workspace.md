# Workspaces

A repository workspace identifies a GitHub repository independently of the environment that runs it. Each thread pins an environment. On first use there, Ollupi creates or reuses a managed checkout under `<environment-root>/repositories/<owner>/<repo>` and verifies its Git metadata and origin. An imported checkout linked to a GitHub repository is copied into that managed location before execution; the original folder is left untouched. The same workspace can therefore have separate checkouts in several environments.

A local folder project uses the chosen directory in place on the Desktop-managed Mac. Like scratch and hub workspaces, it stays in its environment while unlinked. The `workspace` provider operates through the selected environment's `sandbox.Box`; directory, read, write, network and escalation behavior belongs to that provider rather than to a built-in local sandbox. A workspace also carries instructions, provider choices and a kind (`project`, `scratch`, or `hub`). See [Persistence and recovery](/engine/persistence), the [gateway protocol](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go) and [Sandbox](/engine/sandbox).

[Full guide in Chinese](/zh/engine/workspace)
