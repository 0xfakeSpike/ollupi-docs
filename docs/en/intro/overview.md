# Where does Ollupi run?

Desktop is a Mac application built on the Ollupi runtime. Suppose you ask it to find deadlines in meeting notes and check them every week. Whether that works while you are away depends on where the conversation, files and browser live.

## Choose a setup

| Goal | Start here | Before leaving |
|---|---|---|
| Work with files on your Mac | [Install Desktop](/app/install) and choose a local folder | Close the window, keep the Mac awake and leave the app running |
| Schedule work while your laptop is closed | [Run a server](/operate/server) with an independent sandbox | Keep the files there and avoid steps that need your laptop’s browser |

## Follow a weekly report

1. **Desktop** sends your message and attachments to the selected server. The built-in browser runs on this Mac.
2. **The server** stores conversations, schedules messages and calls your configured model. Even a local deployment can send text, file excerpts and tool results to a remote model provider.
3. **The sandbox** reads the material in the conversation’s environment. Two environments can have different files for the same project. Edits to a local folder change the originals.
4. **You** review the result in the target conversation. Approvals wait for you. Stopping a turn leaves completed writes and external requests in effect.

[Choose a workspace](/app/sessions) · [Limit actions](/app/permissions) · [Back up data](/app/config)

## How can so many tasks stay open?

A conversation waiting for an answer stays in the database and frees its execution slot. After a restart the server finds runnable work again. If an operation started without a recorded result, inspect its effects before retrying. See [pooling](/intro/why), [recovery](/engine/persistence) and [measurements](/benchmarks/).
