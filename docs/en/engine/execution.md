# Execution model

User turns, subagent turns and scheduled-job turns share one execution pool. A place in it is called a slot; there are 32 by default. Tool calls marked `background: true` have a pool of their own. The scheduler (`schedule`) decides which session (thread) holds a slot, and the run (`run`) moves the current turn forward inside that slot.

There are three launchable subagent roles: `general-sub-agent`, `explore-sub-agent` and `verify-sub-agent`. General is the deep, broad worker; explore is deep but read-only and may use workspace, web and browser providers; verify is a standard-limit, read-only checker without web. A thread can be `idle`, `active`, `waitingOnApproval`, `waitingOnUserInput` or `waitingOnClient`. The last state is used while a declared client/device tool is waiting for the selected connected device.

## Steering in the development version

This behavior applies to the unreleased runtime. A turn gets its ID when the message is accepted. If steering commits first, normal completion rechecks for unanswered input. If the target has already completed normally, the server queues a new turn at the tail under the usual submission rules and returns its actual `turnId`. Interrupted or failed turns stay closed. Retry with the original `expectedTurnId` and `clientRequestId`.

[Full guide in Chinese](/zh/engine/execution)
