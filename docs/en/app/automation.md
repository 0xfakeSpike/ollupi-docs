# Scheduled tasks and memory

Scheduled tasks send a message to an existing conversation at a specified time. Memory keeps durable preferences, project decisions and verified facts for later conversations. Both are owned by the Ollupi server rather than the Desktop window.

## Schedule a delivery check

In the [practice conversation](/app/review), first send this manually.

> Reread meeting.txt and progress.txt. Quote the outstanding conditions for delivery and highlight changes since the last check. Reply here only. Do not edit files, go online or send anything.

Open **Schedule**, select that workspace and conversation and schedule one occurrence a few minutes ahead. Check the next delivery time. Look for a new message and a report in the conversation. A message alone may still be queued or waiting for approval. Once verified, create a weekly schedule.

Use memory for preferences like date formatting. Put filenames, recipients and restrictions in the scheduled message so each run receives them.

## Scheduled tasks

Open **Schedule** in the sidebar. Tasks are grouped by repository workspace and by each environment's default scratch workspace.

To create one, choose an active workspace and one of its top-level conversations, then enter a unique name, schedule, optional run limit and message. The picker supports once, hourly, daily, weekdays, weekly and monthly schedules. The target conversation keeps its history, model, environment and permissions; if it is busy, the scheduled message queues behind the active turn.

Cron expressions are interpreted in the local time zone of the `ollupi serve` process. For a remote deployment, keep the server and Desktop display time zones aligned if you expect a selected wall-clock time to match on both machines.

A task does not run while it is paused, or while its target conversation or workspace is archived. Reporting-subagent conversations cannot be task targets. On resume, a paused task calculates its next future time. When a server restarts or an archived target is restored with an overdue task, Ollupi sends at most one occurrence and advances directly to the next future time; it does not replay every missed interval.

The scheduler runs in Ollupi:

- Closing the macOS window leaves Desktop and its managed local Ollupi running, so tasks continue.
- ⌘Q stops the local Ollupi managed by Desktop; tasks cannot run until it starts again.
- A separately operated remote `ollupi serve` continues after Desktop exits. A task that needs the Desktop browser device still cannot complete that browser action while the device is disconnected.

## Memory scopes

Memory has two levels:

- **All conversations** applies to the whole profile.
- Each repository workspace and each environment scratch workspace has its own local memories.

A conversation shown as **Default workspace** uses the selected environment's scratch-memory scope; there is no single cross-environment “general” scope. Repository memories are shared across that project's environment checkouts.

Open **Memory** to search, edit or forget entries. A local entry can be moved to the profile-wide scope and moved back to its origin. Manual edits and forgotten entries are protected from being silently recreated by later extraction.

The global tab also controls whether memory is used, whether completed turns are learned from, and which model performs extraction. With no extraction model selected, existing memories can still be used but new ones are not learned. The status view shows active memories, pending turns, failures and the next retry.
