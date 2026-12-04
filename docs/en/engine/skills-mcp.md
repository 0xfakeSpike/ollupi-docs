# Skills and MCP

Skills and MCP bring user-owned capabilities into the model. Skills are validated packages stored per user in SQLite, not directories configured on `host.Config`. A package contains instructions, optional UTF-8 files and one or more of the current roles (`full-main-agent`, `compact-main-agent`, `hub-main-agent`, `general-sub-agent`, `explore-sub-agent` and `verify-sub-agent`). Clients manage them with `skill/parse`, `skill/list`, `skill/read`, `skill/set` and `skill/delete`.

The built-in `skills` provider is always registered. It exposes `list_skills`, `activate_skill` and `read_skill_resource` for the caller's role. Activation persists the instructions as a conversation artifact and materializes supporting files under `.ollupi/skills/<name>` in the thread's sandbox environment. MCP servers remain per-user tool services stored in SQLite and run through the user's environment.

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/skills-mcp).
:::

The full page covers:

- Why it is designed this way
- What a skill is
- Per-user storage and gateway management
- Role assignment and activation
- How a skill enters the context
- Configuring MCP servers
- The MCP client
- Failure, status and cleanup
- Permissions and the sandbox
- The workspace layer
- Limits and known issues
