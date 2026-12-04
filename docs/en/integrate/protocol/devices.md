# Devices and client tools

A gateway connection may name the user's device and declare tools that run on that device. The desktop app uses this mechanism for its browser tools: the engine records and schedules the call, while the connected app inspects or changes the visible browser tab and reports the result.

## Declare a device

`initialize` always includes `clientInfo` and may also include:

```json
{
  "device": {"id":"macbook-pro","name":"MacBook Pro"},
  "tools": [{
    "id":"browser",
    "description":"The browser in the Ollupi app",
    "tools":[{"name":"browser_click","description":"…","inputSchema":{"type":"object"},"annotations":{},"describe":true}]
  }]
}
```

Device and provider IDs and tool names use 1–64 letters, digits, `_`, or `-`. Tool names must be unique across the declaration and input schemas must resolve. Declarations live only while the connection is online; they are not stored. If two connections declare the same provider or tool, the most recently connected declaration is what the agent sees.

The engine prefers the device that ran the previous call from the same provider, then the device that submitted the turn, then the most recently connected device that offers the tool. This keeps stateful tools such as browser tabs on one device when possible.

## Durable call lifecycle

Device calls are conversation-log entries rather than synchronous gateway requests. The turn releases its execution slot and the thread becomes `waitingOnClient`. A device can discover calls both from `item/changed` and with `clientTool/list`; reconnecting and calling the list recovers work that was already waiting.

Some tools set `describe: true`. Their first stage is `describe`: the device answers `clientTool/describe` with human-readable `text` and a stable permission `match` such as a site hostname. The engine then applies permission rules and approval. If allowed, the item moves to the `call` stage. A device that cannot describe the action ends it with `clientTool/result` and `error` without running it.

At either stage the device has 120 seconds to answer. A describe-stage timeout says nothing ran; a call-stage timeout says the result is unknown and must be checked before retrying. The deadline is in the conversation log, so a server restart does not reset it.

## Methods

| Method | Purpose |
|---|---|
| `clientTool/list` | List calls waiting for this connection's `device.id`, oldest first. |
| `clientTool/describe` | Supply `{threadId, itemId, text, match}` for a call in the describe stage. |
| `clientTool/result` | Finish a call with `output` or `error`, plus optional generated files. |
| `clientTool/readFile` | Read a file argument that the call explicitly named from its workspace environment. |

All four methods return `-32022` when the connection did not name a device. A stale item or wrong device returns `-32012 noSuchRequest`.

`clientTool/result.files` contains base64 `ClientToolFile` objects. Output is limited to 1 MiB; each file is limited to 8 MiB and is saved in the conversation environment's folder for the tool provider. `clientTool/readFile` also returns base64 and reads only a path recorded from a declared `fileArguments` field, through the environment's normal sandbox checks.

`ItemRow.client` records the stage, device ID and name, permission match, file paths, ask/deadline times, and whether a description was received. This is the durable state a client renders; the live device registry itself is intentionally ephemeral.

## Code locations

The wire types and handlers are in `gateway/devices.go`; the live registry and declaration validation are in `device/device.go`; durable dispatch, timeout, result, and file handling are in `run/device.go` and `app/devices.go`.
