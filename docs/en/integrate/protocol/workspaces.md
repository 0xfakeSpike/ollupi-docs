# Workspaces and environments

A repository project workspace identifies a GitHub repository. The environment determines where its session runs commands and reads or writes files. Each environment can clone the repository on first use and reuse its own checkout afterward. Every environment also owns one `scratch` workspace; the user's `hub` and local project folders without a repository link remain fixed to their saved environment.

- Register a repository through `workspace/add` with `githubUrl`. An optional `path` imports a checkout in the selected environment. To bind a local folder in place, send an absolute `path` without `githubUrl`. Use the first environment whose provider reports `localFolders: true` in `environment/list`.
- Use `workspace/linkRepository` to link an existing project without losing its folder or conversation history.
- Use `thread/start` with a repository `workspaceId` and any `environmentId` owned by the user to start a session in that environment. Fixed workspaces accept only their saved environment. Omitting `workspaceId` selects the chosen environment's scratch workspace; omitting the environment uses a saved import environment when present, otherwise the user's first environment. The session retains both IDs.
- Use `workspace/resolve` with the same IDs to read the display path from metadata. This call performs no sandbox or filesystem operations. When an independent Mac runner has never reported its root, the path is empty until the first actual sandbox operation. A bound import returns its original path. If that folder has disappeared, checkout preparation reuses the matching managed repository or clones it in the environment. Success clears the old binding. During a clone, the engine checks progress every 15 seconds. It stops a clone after five minutes without progress or after 30 minutes total. A managed checkout returns its target path even before it exists. File access, Git operations, terminal sessions and agent runs prepare the checkout. Pass that environment to file, Git, and terminal operations as well.
- Use `environment/list` to discover the available sandbox providers. An operator can see an endpoint and its token status when the provider exposes that metadata.
- Browse and create folders with `environment/listFolders` and `environment/makeFolder`. List and preview project files with `workspace/listFiles`, `workspace/readFile`, and `workspace/statFile`; fetch complete image/PDF previews from the authenticated `/workspaces/{workspace}/files/{path...}` path.
- Read and change Git state with `workspace/changes`, `diff`, `stage`, `unstage`, `discard`, and `commit`. Repository operations take the same optional `environmentId` as `workspace/resolve`.
- Open, resize, and close a workspace shell with `terminal/open`, `terminal/resize`, and `terminal/close`; stream it through the authenticated `/terminals/{terminal}` WebSocket path.

`WorkspaceKind` (`project`, `scratch`, or `hub`) describes returned rows; it is
not an input to `workspace/add`, which registers a repository or a local folder. A user's
first environment cannot be deleted. Another environment can be deleted only
when no thread selects it and no non-scratch workspace remains bound to it;
its scratch workspace is removed together with the environment. Archived and
child threads still count, as do archived fixed workspaces and repository
projects that still retain an imported environment binding.

See the [Chinese API reference](/zh/integrate/protocol/workspaces) for row types, notifications, and the remaining workspace and environment methods.
