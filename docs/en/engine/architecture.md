# Engine architecture

The Ollupi engine is a Go library at `github.com/0xfakeSpike/ollupi`. A host opens the user-runtime database (`data/store.sqlite`) together with the deployment catalog (`data/deployment.sqlite`), assembles app, run, schedulers, usage, memory extraction, tools and an optional gateway, and supplies one or more sandbox providers. A serialized writer keeps append-only conversation changes ordered, while a four-connection read-only pool serves snapshots. Store events are delivered in commit order by a dedicated feed dispatcher.

![Single-shard architecture. The gateway submits commands through app. The feed wakes the agent and tool schedulers. Model and tool results return to SQLite.](/images/message-path.svg)

[View components and feed subscribers](/images/architecture.svg)

The deployment catalog is the source of model providers and limits. User settings choose the default conversation model and optional learning model. Workspaces identify projects; a GitHub project is checked out under the environment selected for each thread, so the same workspace can run in more than one environment. The engine has no built-in local sandbox: environments are opened through configured `sandbox.Provider` implementations.

[Full guide in Chinese](/zh/engine/architecture)
