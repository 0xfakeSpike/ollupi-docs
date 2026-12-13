# Hub

The hub is the one place where a user plans all of their projects: the user says what they want done, the hub hands each piece of work to a session in the right project and explains it there, then comes back to see how far those sessions have got. Super Agent can use `read_workspace_readme` to check live project descriptions before delegating. Missing READMEs yield empty content. Use `find_conversations` and `read_conversation_trace` to diagnose stalled work. Project conversations handle approvals. See [a review across two projects](/app/delegate).

The hub has two parts: a workspace called hub, and the hub main agent that answers in it. For what a workspace and a session are, see [Core concepts](/intro/concepts); for the kinds of workspace and their protocol methods, see [Workspaces and environments](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go).

[Full guide in Chinese](/zh/engine/hub)

The full page covers:

- Why it is designed this way
- The deployment switch and the workspace
- The hub's sessions
- Tools
- Messages, and waiting on the user
- Migrating the to-do list
- Limits and known issues
