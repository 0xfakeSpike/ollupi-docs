# Workspaces and sessions

A workspace groups conversations, instructions, permissions, memories and scheduled tasks. An environment decides which Sandbox actually holds its files and runs its commands.

## Reading conversation status

The sidebar and Super Agent’s todo panel use the same indicators. Open a conversation marked **Waiting** to approve an action or answer a question. A pulsing dot means work is in progress. With Reduce Motion on, a ring around the dot replaces the pulse. A small solid dot marks an unread reply.

A red exclamation mark means the latest turn failed. Open the conversation to see why. Stopping a turn yourself leaves no error marker. When none of these indicators apply, the sidebar shows the last update time.

## Repository workspaces

Choose **Add workspace** and enter a GitHub SSH or HTTPS URL.

- One repository is one logical workspace, shared by its conversations and settings.
- A new conversation can use any available environment. Ollupi prepares a separate checkout of that repository in each environment when it is first needed.
- Files, Git changes and the terminal refer to the checkout in the conversation's selected environment. Uncommitted changes in two environments are independent.
- Workspace settings hold its name, instructions and permissions. An unlinked folder project shows its original folder and a **Link GitHub repository** action.
- Archiving hides a project and its conversations until it is restored.

## Local folders

With the Desktop-managed local server running, choose **Add workspace → Local folder** and select an existing directory. The session uses that folder in place on this Mac. No GitHub repository is required.

## Scratch workspaces

**Default workspace** in the new-conversation picker means “no project selected,” not “no filesystem.” Every environment has a built-in scratch workspace with its own folder, conversations, memories and scheduled tasks. Its Files, Environment and Terminal panels work like those of a project. Choosing another environment chooses another scratch workspace.

## Environments

An environment is an execution location supplied by an Ollupi Sandbox provider. It may be on this Mac, another Mac, or a cloud Sandbox; it is not necessarily a local Desktop folder.

- Choose the environment before sending the first message. If none is selected, Ollupi uses the profile's first available environment.
- A repository workspace resolves its checkout in that environment.
- A conversation keeps the environment in which it started, and its subagents use the same workspace and environment.
- Manage environments under **Settings → Environments**. Provider configuration controls whether terminals and full-access commands are available.
- A folder project stays in its original environment until linked to a repository.

## Conversations

The sidebar groups conversations by repository workspace or environment scratch workspace.

- Click **New task** (⌘N), then **Default workspace** below the message box to select a project or choose **Add workspace…**. You can also click + beside a project. Choose the environment, model and policy, then send the first message to create the conversation. To resume work across projects, click [Super Agent](/app/delegate) in the sidebar.
- Rename it from the sidebar or title bar.
- An archived conversation accepts no new messages and its scheduled tasks are skipped until it is restored.
- Deleting it also deletes its attachments, reporting-subagent conversations and scheduled tasks, but not files in its checkout.
- A started conversation can be exported as Markdown or full JSON.

While the agent is working, Enter interrupts it with the new message, ⌥Enter queues a message for the next turn, and the square button stops the current turn.

## Attachments and workspace files

You can paste, drop or select images and UTF-8 text files, up to ten per message. Desktop first sends each file to the active Ollupi server through the authenticated HTTP `POST /uploads` endpoint, then sends the one-use upload ID in the message. This works when Desktop and Ollupi are on different machines; a message with images is rejected if the selected model cannot accept them.

Sent attachments are read back through the authenticated attachment route. Workspace files remain in the selected environment: directory and text metadata use gateway RPC, while complete images, PDFs and Markdown images use the authenticated `workspaceFile` HTTP route with both the workspace and environment. A file link in an agent reply opens the **Files** panel; a remote workspace file is not assumed to have a local default application.

## Subagents

The main agent can launch three reporting subagents:

| Subagent | Purpose |
|---|---|
| General | Completes an independent task that may make changes, such as code, writing or browser work |
| Explore | Read-only investigation of code, files, the web or browser content, with path or URL evidence |
| Verify | Builds, tests and tries finished work, then reports a verdict without fixing it |

They use the parent's workspace and environment and cannot launch more subagents. Their conversations are view-only; send follow-up instructions in the parent conversation.

## The browser is a Desktop device tool

The built-in browser does not run in the project Sandbox. Desktop registers this Mac's browser as device tools with the connected Ollupi server, and a local or remote server dispatches browser calls back to that connected Desktop device. Tabs belong to the conversation; changing environments does not move them to the environment host. The matching Desktop device must be connected for the agent to use its browser.

On macOS, closing the window only hides it, so Desktop and its managed local server keep running. ⌘Q exits Desktop and stops the local Ollupi and Mac Sandbox runner that it manages. A separately operated remote `ollupi serve` continues independently.
