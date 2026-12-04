# Workspaces

A project workspace identifies a GitHub repository independently of the environment that runs it. Each thread pins an environment. On first use there, Ollupi creates or reuses a managed checkout under `<environment-root>/repositories/<owner>/<repo>` and verifies its Git metadata and origin. An imported standalone checkout is copied into that managed location before execution; the original folder is left untouched. The same workspace can therefore have separate checkouts in several environments.

Scratch and hub workspaces remain tied to their environment. The `workspace` provider operates through the selected environment's `sandbox.Box`; directory, read, write, network and escalation behavior belongs to that provider rather than to a built-in local sandbox. A workspace also carries instructions, provider choices and a kind (`project`, `scratch`, or `hub`). See [Persistence and recovery](/engine/persistence), the [gateway protocol](/integrate/protocol/workspaces) and [Sandbox](/engine/sandbox).

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/workspace).
:::

The full page covers:

- Why it is designed this way
- Mechanism
- Workspace tools
- Limits and known issues
