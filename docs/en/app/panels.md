# Browser, files, environment and terminal

Each conversation keeps its own open panel and panel state. The header offers the Browser at any time, Files, Environment and Terminal for either a project checkout or an environment's scratch workspace, and Tasks and Context after the conversation starts. The hub also has Todos.

A repository workspace is resolved together with its environment. Conversations in the same workspace and environment share the same tree, Git changes and terminal; the same repository in another environment has a different checkout.

## Browser

The built-in browser is shared by you and the agent. Tabs belong to the conversation and survive switching away and back. Site logins are stored in Desktop's own browser data, separately from Chrome; bookmarks may include a read-only view of Chrome profiles, and downloads go to the Mac's Downloads folder.

The browser is a device tool on the Mac running Desktop, not part of the selected Sandbox. A remote Ollupi server dispatches browser actions back to the connected Desktop device, while files and commands remain in the remote environment.

Browser actions follow the conversation's approval policy. A website's requests for camera, microphone, location, screen or USB access are asked separately by Desktop; some answers are remembered per site and device-sensitive permissions are asked every time.

## Files

The Files panel is read-only and reads the selected environment's checkout through Ollupi.

- Folders expand in a tree and files open in place.
- Text is syntax-highlighted. Markdown renders by default and can show source; relative file links and images stay in the same checkout.
- CSV and TSV files can render as a table. Images are previewed and PDFs use the built-in viewer. Other binaries show their type and size, and large text previews are truncated.
- Complete images, PDFs and Markdown images are fetched through the authenticated HTTP `workspaceFile` route with the workspace and environment.
- Paths can be copied. A remote workspace is not assumed to exist in Finder on the Desktop Mac.

## Environment

The Environment panel shows Git changes for the current checkout. It can stage or unstage files, discard changes after confirmation, inspect diffs and commit the staged files. An untracked file is moved to the provider's trash when that provider supports trash. The details identify the environment, resolved folder and branch or detached commit.

This panel is about Git state in the selected checkout; environments themselves are managed under **Settings → Environments**.

## Terminal

The terminal is your shell in the current checkout or scratch folder. Ollupi starts it through that environment's Sandbox provider and streams it to Desktop, so it may be running on another machine. It is not an agent tool and does not use the agent approval policy.

One terminal is shared by a workspace and environment. It keeps running on the server when the panel or window closes, and reattaching replays its output. Restart ends that shell and starts a new one. Archiving the workspace, removing its environment, or stopping the server that owns it ends it.

## Tasks, context and todos

**Tasks** shows the agent's latest plan and completion count. **Context** shows current prompt usage and compaction history. **Todos** belongs to the hub and tracks work assigned to project conversations.
