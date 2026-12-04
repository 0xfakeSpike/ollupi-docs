# Built-in browser

The built-in browser is a Chromium tab inside the app, to the right of the conversation, shared by the agent and the user. The agent can open pages, read them, click, paste and upload files; the user sees what it is doing and can take over at any time, for example to sign in to a site the agent cannot get into.

The browser belongs to the desktop app, not the Ollupi or Sandbox process. The renderer declares this Mac and the `browser_*` tool catalog during gateway initialization. The main process owns every `WebContentsView`; Playwright reads and acts on the same tab the user sees through an in-process CDP proxy, without opening a debugging port.

Ollupi stores each browser call as a durable device wait. Desktop receives it from `item/changed` or `clientTool/list`, sends `clientTool/describe` so permissions can be judged by host, calls the main process over IPC, and sends `clientTool/result`. Calls survive a reconnect and expire on the server; a call interrupted by app termination is not blindly repeated.

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/desktop/browser).
:::

The full page covers:

- Tab ownership
- Placing the view
- The device-tool path (`initialize` → `clientTool/describe` → `clientTool/result`)
- Tools
- Snapshot format
- How Playwright reaches the tabs
- The address bar
- Device permissions
- Sign-in partitions
- History and bookmarks
- Limits and known issues
