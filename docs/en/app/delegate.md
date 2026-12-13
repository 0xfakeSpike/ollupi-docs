# Coordinate projects with Super Agent

Use **+ beside a project** to start a separate conversation when you know which files to work on. For work that spans projects, choose **Super Agent** or **New task** (⌘N) in the sidebar.

Desktop 0.8.60 and iOS 1.0.2 share one Super Agent conversation when both connect to the same Ollupi v0.35.44 gateway with the same profile. On iOS, open the Super Agent tab to continue. Sending the first message creates the conversation. If both devices send at once, both messages go into that conversation.

Back up the data directory before upgrading. The server migrates SQLite to schema 40 on first launch. Older versions cannot open it. If you have several conversations, the migration selects the most recently updated unarchived top-level conversation. Search for older titles or messages with ⌘K in Desktop. After you archive the current conversation, the next message starts a new one.

## Check the scope first

Suppose you maintain two workspaces, Product Notes and Support Handbook. Start a release review with this request.

> Read the candidate projects’ READMEs. Tell me what each covers and which files you would check. Ask if anything is ambiguous. Do not delegate or edit yet.

Super Agent can read the current README at each candidate project’s root. If it is missing, names, folders and conversations provide context. Correct mistakes by naming the workspace and exclusions. Document ownership, entry points and exclusions in the README for future assignments.

## Delegate and verify

> Create two todos. Check the installation instructions in each project separately. Read only. Do not publish. Return file paths and quotes, marking missing steps.

1. Open **Todos** and check the linked conversations. Messages identify Super Agent as the sender acting for you.
2. Handle questions and approvals in the target conversation. Delegation can happen directly. Each project applies its own permissions, so check both policies before a read-only review.
3. Ask “Which tasks need me? Compare the quoted steps and show differences.” If a conversation stopped, inspect its reply and tool results to see whether it found the file.

Look for **two sources and one comparison**. If you only get a completion notice, request evidence in the original conversation. Delegating again risks duplicate work.

## Choose a model for one conversation {#conversation-model}

Ask Super Agent to list available models with their providers. If the list includes `main/review`, try these requests.

- **Choose at dispatch** “Use main/review to check the Support Handbook installation steps. Keep the default for Product Notes.”
- **Switch and continue** “In the Support Handbook review conversation, use main/review to verify the quotes again.”
- **Switch only** “Set the Support Handbook review conversation to main/review without sending a message.”

Check the model beside the composer in the target conversation on Desktop or iOS. Running and queued turns keep their original models. New turns use the selected model until you change it again. A manual selection at send time takes precedence. Other conversations and the account default stay the same.

## Choose the right mechanism

| Need | Use |
|---|---|
| Track results across projects | Super Agent and todos linked to project conversations |
| Split an investigation inside one project | Subagents share the parent workspace and environment and report back |
| Repeat the check weekly | [Schedule a message](/app/automation). A todo alone has no timer |

[Inspect changes](/app/panels) · [Review approvals](/app/permissions) · [Delegation internals](/engine/hub)
