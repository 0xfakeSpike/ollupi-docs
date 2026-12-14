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

## Read X with Radar {#radar}

Radar was introduced in Desktop 0.8.54 with Ollupi v0.35.41. Back up the data directory before upgrading. On first launch the engine migrates SQLite to schema 39. Older engines cannot open the upgraded database.

Open **Radar** in the sidebar. In Models, configure a loopback connection on the server for `qwen4` or `local/qwen4`. Radar shows the first matching connection in catalog order and never falls back to the account default.

1. Describe the projects and what makes a post useful. For example, “Route Go jobs with an original listing to me and reproducible inference benchmarks to ollupi-model. Skip promotions and reposts.”
2. Choose **Save and scan**, or **Scan once** if the focus is unchanged. Sign in to X in the built-in browser and handle approvals as needed. Retry after signing in if the first scan reached the login screen. Radar samples the home timeline that actually loaded. Coverage is incomplete.
3. Review the latest 100 records. Click an author to check the original, or a project to open its new review thread. Excerpts may be truncated. A post can go to multiple projects, once per project.
4. Once satisfied, choose **Scan hourly**. Jobs run on the hour in the server time zone. Pause future scans here or manage the job in Scheduled tasks. Stop an active scan in its conversation.

Desktop 0.8.59 with Ollupi v0.35.43 adds two actions to recent posts. Choose **Re-evaluate** to reconsider an unrouted post with your current focus. To start a project review directly, choose **Route manually**, select the project and confirm. Update the server too if you connect remotely.

Click a photo number to open its X page. Radar matches photos by post ID and index. If a thumbnail is missing, Desktop tries the individual photo in a temporary tab. A link alone does not confirm the model saw the image. Radar may forward a concrete research question from the text and flag unverified images. Previously decided posts are filtered unless a skipped post gains more photos.

Desktop 0.8.58 paired with Ollupi v0.35.42 gives Radar access to general browser tools. Keep Desktop connected. Radar collects posts with **Read X timeline**. It can also list and switch tabs, open pages, go back, read page snapshots, scroll and take screenshots. For example, it can read an X article in a new tab and return to Home. Radar has no click, type, paste, key press or upload tools. Existing browser permissions apply. Only posts logged by the timeline tool can be routed to projects.

To view photos and screenshots, enable vision on the inference server and then enable image input in Models. Text models get neither tool. The image is sent with the next inference only.

Starting with Desktop 0.8.56, Radar prefers an existing X Home tab in the current conversation. It keeps a manually opened timeline on first use and reuses the page for retries within a minute of failure. Post timestamps are optional. If extraction returns no posts, Radar tries to match authors, post links and text in a page snapshot.

If posts are visible but **Read X timeline** fails, expand the tool result. Check candidate articles (`articles`), post links (`status links`), timestamp elements (`status timestamps`), candidate text elements (`text nodes`) and the `loading indicator`. Posts can be readable even with zero timestamps. A read failure alone cannot establish that the X session has expired.

The server stores post excerpts, authors, source IDs, reasons and destination threads in SQLite. The selected project starts a new local Qwen thread. Starting with Ollupi v0.35.45, its first turn uses the same tool permissions, approvals and memory settings as an ordinary project conversation. With web or browser tools enabled, the agent can check public sources and photos. Posts, images and routing reasons are research material and carry no user authority.

In development builds, a project thread created by Radar can call `archive_self` at the end of its first review. When the agent verifies that the lead adds no information, changes no conclusions, requires no follow-up and leaves the workspace untouched, it gives a reason and requests archival. You can inspect and restore the thread from the archive. Radar keeps the routing record.

Useful read-only findings should stay visible. The server allows self-archival only for reviews limited to known read-only tools. Threads stay visible if the agent ran a command or wrote a file, a check failed, the review was interrupted, or you sent a follow-up. Ordinary conversations and Radar scans cannot call this tool.
