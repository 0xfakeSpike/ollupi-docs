# Search

Ollupi has three unrelated search paths: its own sessions, messages, scheduled tasks and memories (the protocol's `search` method), files in a workspace (the model's `grep` and `glob` tools), and the web (none). They differ in matching, indexing and permissions; when something cannot be found, first check which path was used.

Supplying `workspaceId` restricts sessions, messages and scheduled jobs to
that workspace, and searches memories from that workspace plus global memory.
Omitting it searches every current workspace owned by the user and all of the
user's memories. Current threads always have a workspace; an omitted project
at thread creation is represented by the selected environment's scratch
workspace, not by a separate "general" thread scope.

[Full guide in Chinese](/zh/engine/search)
