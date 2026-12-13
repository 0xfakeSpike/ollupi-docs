# Hub

The hub is the one place where a user plans all of their projects: the user says what they want done, the hub hands each piece of work to a session in the right project and explains it there, then comes back to see how far those sessions have got. Super Agent can use `read_workspace_readme` to check live project descriptions before delegating. Missing READMEs yield empty content. Use `find_conversations` and `read_conversation_trace` to diagnose stalled work. Project conversations handle approvals. See [a review across two projects](/app/delegate).

The hub has two parts: a workspace called hub, and the hub main agent that answers in it. For what a workspace and a session are, see [Core concepts](/intro/concepts); for the kinds of workspace and their protocol methods, see [Workspaces and environments](https://github.com/0xfakeSpike/ollupi/blob/v0.35.40/gateway/protocol.go).

Ollupi v0.35.44 keeps one current conversation per hub. SQLite migration 40 selects the first unarchived top-level conversation ordered by update time, creation time and ID, all descending. Older conversations remain searchable with the `hubHistory` flag. A late reply in an older conversation cannot replace the current one.

Desktop 0.8.60 and iOS 1.0.2 resume the current conversation through `thread/list` scoped to the hub. Concurrent `thread/start` calls queue both first messages in the same conversation. Use the returned thread ID and reuse the proposed UUID on retry. Restoring an archived conversation preserves any newer current conversation.

## Model selection

`list_models` returns the available connections and the default. Pass a `provider/model` connection to `start_conversation` or `send_message` to choose a model when sending work. Use `set_conversation_model` with `conversation` and `connection` to change the next model without sending a message.

An explicit choice takes precedence over the pending `nextConnection` reported by `thread/changed`, then the last queued turn's model, then the user's default. The next successful enqueue clears the pending choice. Running and queued turns retain their original models. Check the inherited connection with `list_conversations` and each turn's connection with `read_conversation`.

[Full guide in Chinese](/zh/engine/hub)

The full page covers:

- Why it is designed this way
- The deployment switch and the workspace
- The hub's sessions
- Tools
- Messages, and waiting on the user
- Migrating the to-do list
- Limits and known issues
