---
components: ["ChatApproval"]
description: A chat approval is a question in the answer of an assistant, before it changes something. Once it is answered, one line stays that says who allowed what.
keywords: ["agent", "permission", "confirm", "AI", "tool calls"]
---

<script>
  import { ChatApproval, Stack } from "carbon-components-svelte";
</script>

## Basic

An assistant that can change things asks first. Put ChatApproval at the end of its [ChatMessage](/components/ChatLog). The question names the change, the default slot says how much it touches and what follows from it, and `allowText` names the action.

When the user allows it, `status` becomes `"working"` and `allow` is dispatched. Set `status` to `"done"` once the work is finished, or back to `"pending"` to ask again when it failed. When the user says no, `status` becomes `"denied"` and `deny` is dispatched.

Show a value that changes as before, an arrow and after, as in the example. The value before is gray, not crossed out, so that both can be read.

Afterwards one line stays. Say in `resultText` what changed, who allowed it and when. Set `undoText` when the change can be taken back, and handle `undo`.

<FileSource src="/framed/ChatApproval/ChatApproval" />

## What can't be undone

Set `danger`. Set `confirmationPhrase` to have the user type a phrase, such as the name of what gets deleted, before the button works.

<FileSource src="/framed/ChatApproval/ChatApprovalDanger" />

## Asking less often

Set `rememberText` to add a checkbox, and say in it what is allowed and for how long. The `allow` event has `remember`. It has no effect with `danger`, which asks each time.

## No answer

No answer is a no. How long the question waits is up to you: set `status` to `"expired"` when the time is over. Ask one question at a time.

<Stack gap={3}>
  <ChatApproval status="denied" />
  <ChatApproval status="expired" expiredText="No answer in 30 minutes. Nothing changed." />
</Stack>

## Accessibility

The question is a group with `titleText` as its name. The focus doesn't move when it appears, so a user who is typing isn't interrupted, and a press in the first 500ms doesn't count, since it was meant for what stood there before. After a press the buttons are gone, so the focus goes to the line that stays, and <DocKbd label="Tab" /> goes on to the `undoText` button. A ChatLog reads the question and the line out. Outside of one, ChatApproval announces them itself.

## Usage

| Do | Why |
| --- | --- |
| Name the action in `allowText`, such as "Raise the limit". | "Allow" alone says nothing when the question has scrolled out of view. |
| Keep the composer free while the question is open. | The user can answer "Only on six nodes" instead. |
| Use a [ConfirmModal](/components/ConfirmModal) or a [Popconfirm](/components/Popconfirm) for something that the user pressed. | They answer to the user. Here the question comes from the assistant, maybe minutes later. |
