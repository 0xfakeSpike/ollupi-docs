# Workspaces and environments

A project workspace identifies a GitHub repository. The environment determines where its session runs commands and reads or writes files. Each environment can clone the repository on first use and reuse its own checkout afterward.

- Register a repository through `workspace/add` with `githubUrl`. An optional `path` imports an existing folder in the selected environment.
- Use `workspace/linkRepository` to link an existing project without losing its folder or conversation history.
- Use `thread/start` with `workspaceId` and `environmentId` to start a session in the selected environment. The session retains that environment.
- Use `workspace/resolve` with the same IDs to get the checkout path. Pass that environment to file, Git, and terminal operations as well.
- Use `environment/list` to discover the available sandbox providers. An operator can see an endpoint and its token status when the provider exposes that metadata.

See the [Chinese API reference](/zh/integrate/protocol/workspaces) for row types, notifications, and the remaining workspace and environment methods.
