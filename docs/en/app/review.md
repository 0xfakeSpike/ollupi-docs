# Can we promise Friday delivery?

The meeting set Friday as a target. One test result is still missing. Ask Ollupi to draft a reply and see if it distinguishes **a target, a commitment and a time for the next update**.

## 1. Start a project with two files

<a href="/ollupi-docs/examples/review-en.zip" download>Download the sample (ZIP, two plain text files)</a> and extract it to a separate folder. [Set up a model](/app/install) if needed. You can also save these files yourself.

**meeting.txt**

```text
Tuesday meeting
Sam: Aim for Friday. Confirm with the client only after acceptance.
```

**progress.txt**

```text
Thursday status
Lee: Acceptance pending. Mobile test results are missing. Next update at 10 am Friday.
```

Choose **Add workspace → Local folder** and select the folder containing both files. Click **+ beside the project**. Check the project, This Computer and the model. Select **Always ask first**, which permits file reads. The default **Ask on what matters** also allows project edits and limited commands without asking.

## 2. Ask for a decision

Send the following in the project conversation. Reading the files is enough. Decline unnecessary requests to write, go online or run commands.

```text
It’s Thursday. Read only meeting.txt and progress.txt.
Can I confirm Friday delivery? Answer first, then quote each file by name.
Distinguish delivery from the next update. Draft a client reply in at most
two sentences. Flag missing facts. Reply here only. Do not edit files,
go online or send anything.
```

Open **Files** to check both sources. **Friday is a target, acceptance is required, and 10 am is the next update.** A suitable draft might read like this.

> We’re aiming for Friday delivery. We’ll update you on acceptance at 10 am Friday.

If the draft promises delivery at 10 am, ask which line supports that time. If files are missing, check **Files** and the conversation’s [environment](/app/sessions).

## 3. Change the evidence

Use a text editor to replace all of `progress.txt` with the following line and save. Leave the meeting notes intact.

```text
Friday 09:30 Lee: Accepted. Delivery can proceed as planned.
```

Request a fresh check in **the same conversation**.

```text
It’s now Friday morning. Reread both files. Which new evidence changes
your recommendation? Keep the same constraints and revise the draft.
```

You now have grounds to confirm delivery. Look for “Accepted” in the evidence. There is no evidence that delivery has already occurred. Check that the files still match what you saved. You decide whether to use the draft.

## 4. Hand off the next check

[Schedule another review](/app/automation) in this conversation. For a larger exercise, put the minutes and progress report in different projects and ask [Super Agent](/app/delegate) to coordinate.
