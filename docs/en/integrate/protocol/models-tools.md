# Models, skills, tools and MCP

The deployment operator manages the live model catalog with `catalog/read` and `catalog/set`; ordinary connections see only the models they may select through `model/list`. Skills are per-user records managed through `skill/*`. `tool/list` combines built-ins, host providers, tools declared by connected devices, and the user's MCP servers. The contract types 16 built-in tools; other tool arguments and outputs remain generic JSON.

::: info Full page in Chinese
This page is being translated. The complete version, with every method, notification, type and real message, is [in Chinese](/zh/integrate/protocol/models-tools).
:::

The full page covers:

- Concepts and state: the deployment model catalog, per-user model choices and skills, the user's live tool registry, per-user MCP servers
- Typical flows
- Methods: `catalog/read`, `catalog/set`, `model/list`; `skill/list`, `read`, `set`, `delete`, `parse`; `tool/list`; `mcpServer/list`, `set`, `delete`
- Notifications: `catalog/changed`, `model/changed`, `skill/changed`, `mcpServer/changed`
- Arguments and outputs of the built-in tools: `Plan` and `PlanStep`, `SubagentCall`, `SubagentLaunched`, `CommandOutput`, `FileOutput`, `ReadFile` and `ReadFileOutput`, `Glob` and `GlobOutput`, `Grep`, `GrepOutput`, `GrepFile`, `GrepLine`
- Types: `Model`, `ToolDescriptor`, `Annotations`, `MCPServerConfig`, `MCPServer`, `MCPServerStatus`, providers
- Errors and limits
- Code locations
