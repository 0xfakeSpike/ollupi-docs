# Side panels

The renderer places one side panel beside a conversation: Browser, Files, Environment (Git changes), Terminal, Tasks, Todos, Context or conversation Permissions.

## Ownership and checkout identity

`navigation.panels` stores the open panel and file per conversation ID; the draft uses `DRAFT_BROWSER`. A file selection includes `workspaceId`, relative `path` and optional `environmentId`. This UI state is in memory, while widths are stored locally per panel.

Workspace resources are not keyed by `workspaceId` alone. `WorkspacePanel` constructs a React key from both workspace and environment, and every Files, Git and Terminal request carries the selected `environmentId`. The same repository in two environments therefore has separate checkouts, Git state and terminals. A draft with no project uses the chosen environment's scratch workspace, so its workspace panels are still available.

Browser tabs follow the conversation but belong to the Desktop device rather than the Sandbox. The draft's panel and browser tabs are handed to the new conversation after its first message. Archiving or deleting a conversation forgets its panel and browser tabs.

## Files

`domains/files.ts` calls the Ollupi gateway rather than reading Desktop's filesystem. Returning to a conversation leaves the Files, Git and Terminal panels closed until you reopen them. The Files panel remembers the selected file. Both `workspace/listFiles` and `workspace/readFile` carry the workspace and environment; the engine canonicalizes every relative path through that Sandbox and rejects paths that leave the checkout, including symlinks.

Folders are listed lazily with `.git` and `.DS_Store` hidden. Text previews contain at most 256 KiB. Images and PDFs up to 50 MiB are identified by RPC, then read in full through the authenticated HTTP `workspaceFile` route with the environment query. Markdown images use the same route; CSV and TSV files can render as tables. A file link opens this panel and never assumes that a remote file has a local default application.

## Environment

The Environment panel identifies the environment provider, resolved checkout and branch or detached commit. All operations use environment-aware gateway methods: changes, diff, stage, unstage, discard and commit.

Ollupi runs Git through the selected Sandbox provider, not in the Electron main process. It requests full access when that provider supports escalation so the environment host's Git identity, signing setup and hooks apply. Paths must remain relative to the workspace and are passed as literal pathspecs. Diffs are capped at 512 KiB. Discarding a new file uses the environment provider's Trash capability.

## Terminal

The terminal is owned by the Ollupi deployment. `terminal/open` identifies a workspace and environment; the server reuses one shell per `(user, workspace, environment)` or asks that environment's `Box.Terminal` to start a login shell in the resolved checkout or scratch root.

The renderer attaches through the authenticated `/terminals/{terminal}` WebSocket. Ollupi sends up to 256 KiB of retained output first, then streams output, input and resize events. Closing a panel or Desktop window only detaches; reconnecting replays server scrollback. The shell ends when it exits, the workspace is archived, the environment is deleted, or the deployment stops. The terminal is the person's and does not use agent approval rules.

## Other panels

Tasks derives the latest completed `update_plan` call from the timeline. Context summarizes recorded model-call and compaction statistics. Todos is available in the Super Agent hub. Conversation Permissions edits the most specific policy and rule layer; reporting-subagent conversations remain read-only and do not have this panel.

The Browser implementation is documented separately in [Built-in browser](/desktop/browser).
