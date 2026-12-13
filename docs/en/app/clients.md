# Two applications on one runtime

Ollupi can run inside a Go service or as a standalone process. Desktop and iOS connect to the gateway to present the same conversation, tool request and approval concepts on different devices.

## Desktop brings an execution environment

Local mode starts independent Ollupi and Mac sandbox processes. With a remote deployment, the server schedules work while the device can still provide a browser. The command environment, user interface and conversation store can live in different places.

[Try Desktop](/app/desktop) · [Check a delivery promise](/app/review) · [Device and service boundaries](/intro/overview)

## iOS brings people back to waiting work

The iOS example connects to an existing gateway, selects workspaces, displays conversations and streaming replies, answers questions and handles approvals. The server schedules the agent loop. This describes the SwiftUI project and makes no assumption about a public release.

## Follow an approval

1. A tool needs approval. The engine records the request and releases the conversation slot while it waits.
2. An application connected to the same deployment and profile presents pending work. A person checks the target and decides.
3. Once recorded, the decision allows scheduling to resume. The required environment must still be available. A phone approval cannot replace a disconnected desktop browser.

This explains both offline continuity in a cloud service and why [quitting a local host](/intro/overview) differs from leaving a remote conversation. [Execution model](/engine/execution)
