# Workspaces

A project workspace identifies a GitHub repository. Sessions use a checkout in their selected sandbox environment. Ollupi clones the repository on first use and reuses the checkout on later calls. A workspace imported from an existing folder can still use that folder in its original environment. The `workspace` provider's tools run commands and read and write files there, and which folder a call runs in, where it may write and which permission layer it goes through all follow from the session's workspace. A workspace also carries its own instructions, its choice of providers, and a kind (`project`, `scratch`, or `hub`). See [Persistence and recovery](/engine/persistence), the [gateway protocol](/integrate/protocol/workspaces) and [Sandbox](/engine/sandbox).

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/workspace).
:::

The full page covers:

- Why it is designed this way
- Mechanism
- Workspace tools
- Limits and known issues
