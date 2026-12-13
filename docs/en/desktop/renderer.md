# Renderer

The renderer retains loaded timelines on disconnect and refreshes stale pages on reconnect. It transfers draft tabs to a fresh UUID before submitting the first message. On close or timeout, `submit` retries once against the same backend with a matching contract. See [Lost replies](/journal/submission). The attachment cache has a 64 MiB budget.

The renderer is the React 19 interface, running in a sandbox. It mirrors the engine's state locally and draws the mirror. Server state comes from the gateway into per-domain Zustand stores; pure logic lives in `@ollupi/core`, and components only read stores.

The draft screen chooses a workspace and environment before it creates a conversation. A repository workspace remains selected when the environment changes: `useCheckoutRoot` resolves that repository's checkout in the chosen environment. With no project selected, the draft uses the environment's scratch workspace. Only a fixed-folder workspace is tied to one environment and is left when another is chosen. A created conversation keeps its environment.

Opening the MCP or Tools tab fetches the tool catalog and MCP status. Restoring a conversation only loads its history and display metadata.

Panel UI state is owned by the conversation (or the draft), while workspace panels resolve their data by both `workspaceId` and `environmentId`. Repository checkouts in different environments therefore never share a file tree, Git state or terminal merely because they have the same workspace ID.

Streaming text uses one notification, `item/delta`. Its payload includes `type` (`agentMessage` or `reasoning`), an `offset` measured in UTF-16 code units, and `delta`. `appendDelta` inserts at the declared offset, so a replayed delta is idempotent; a later `item/changed` row replaces the provisional text with the stored full item. The former message- and reasoning-specific delta methods are no longer part of the current contract.

[Full guide in Chinese](/zh/desktop/renderer)
