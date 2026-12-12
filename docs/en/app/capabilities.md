# Skills, MCP and tools

**Capabilities** in the sidebar lists the profile's **Skills**, **MCP** servers and **Built-in tools**, grouped by the agent roles that can use them. The server owns this state, so the same profile sees it from every connected Desktop.

## Skills

A skill is a name, a description that tells an agent when to use it, instructions and optional supporting files. Skills belong to a profile rather than a workspace. An agent initially sees the descriptions and opens a skill's full package only when it needs it.

A skill can be assigned to the main agent, Super Agent, general subagent, explore subagent and verify subagent. Assigning it to the main agent covers both the full and compact main-agent roles, so changing models does not drop it.

Create a skill in the editor or import a folder whose `SKILL.md` is accompanied by scripts or references. Ollupi validates the whole package before replacing anything. Desktop's managed local server does not inject a built-in illustration skill; a standalone deployment only seeds new profiles when its operator starts `ollupi serve` with `--starter-skills`.

## MCP servers

Add either:

- a stdio command, arguments and explicit `KEY=value` environment variables; or
- a Streamable HTTP URL and request headers.

Tools are named `<server>__<tool>`. A server name may contain letters, numbers, `-` and `_`, but not `__`, and `browser` is reserved for Desktop's device provider. Renaming a server changes every tool name and any permission rule that names it.

Configured environment variables and headers are stored as written in the Ollupi store; they are not placed in Desktop's system keychain. A stdio server is not started through a login shell and is not guaranteed to source `~/.zshrc`, so configure required secrets explicitly or inject them through the environment provider.

MCP servers are profile-wide and run through that profile's **first environment**:

- A stdio server is resolved and started by the first environment provider with its root as the working directory. It uses full access when that provider supports escalation; otherwise the provider's limits remain.
- Streamable HTTP requests use the first environment's network transport and the configured headers.

This may be a remote machine rather than the Mac running Desktop. If the first environment is unavailable, the MCP servers are unavailable too. The capability card shows connected tools, connection errors and tools skipped because their names or schemas cannot be exposed safely.

MCP tools follow the same approval engine as built-ins. Ollupi does not trust an MCP server's self-declared read-only or closed-world hints, so every MCP tool is treated as mutating and external for policy purposes: it asks under the first two policies and runs automatically only under **Just do it** or a matching allow rule.

## Built-in tools

Built-in tools are grouped by provider, including workspace files and commands, web fetch, the Desktop browser device, plans, questions, subagents, memory, skills and scheduled tasks. Badges show whether the tool is read-only, potentially destructive or reaches outside the workspace. The displayed tool name is the name used in permission rules.

## Subagent roles

| Role | Intended use |
|---|---|
| General subagent | Independently completes one task that may make changes, including code, writing, images or browser work |
| Explore subagent | Read-only investigation of code, files, the web or browser content, with path or URL evidence |
| Verify subagent | Builds, tests and tries finished work, reporting each result without fixing it |

All three use the parent conversation's workspace and environment, cannot launch more subagents, and report back to the parent. The built-in browser is a Desktop device tool, not a separate browser-subagent role. Super Agent instead coordinates work across project conversations; see [Hub](/engine/hub).

Starting with Desktop 0.8.52, you can describe each project's responsibilities in its root `README.md`. This helps distinguish projects with similar names. Before assigning new work, Super Agent is prompted to read the current files of candidate projects. Saved edits are available on the next read without refreshing a summary. If a README is missing, Super Agent can still use project names, folders and conversation context. Remote connections require Ollupi 0.35.39 or later for this feature.
