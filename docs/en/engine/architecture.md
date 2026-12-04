# Engine architecture

The Ollupi engine is a Go library at `github.com/0xfakeSpike/ollupi`. A host opens the user-runtime database (`data/store.sqlite`) together with the deployment catalog (`data/deployment.sqlite`), assembles app, run, schedulers, usage, memory extraction, tools and an optional gateway, and supplies one or more sandbox providers. A serialized writer keeps append-only conversation changes ordered, while a four-connection read-only pool serves snapshots. Store events are delivered in commit order by a dedicated feed dispatcher.

The deployment catalog is the source of model providers and limits. User settings choose the default conversation model and optional learning model. Workspaces identify projects; a GitHub project is checked out under the environment selected for each thread, so the same workspace can run in more than one environment. The engine has no built-in local sandbox: environments are opened through configured `sandbox.Provider` implementations.

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/architecture).
:::

The full page covers:

- Why it is designed this way
- Layers
- Dependency direction
- How the host assembles the engine
- The full path of one request
- Deployment catalog, sandbox providers and managed repository checkouts
- The writer, read pool and feed dispatcher
- The main objects in the process
- Limits and known issues
