---
components: ["ChatTask"]
description: A chat task is a bar above the composer for work that takes an assistant minutes. It says how far the work is and whether it needs the user, and opens into the plan.
keywords: ["agent", "progress", "plan", "background", "AI", "steps"]
---

<script>
  import { Button, ChatTask, Stack } from "carbon-components-svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import Reply from "carbon-icons-svelte/lib/Reply.svelte";

  const steps = ["Move the nightly batch", "Raise the limit", "Restart the pods"];
</script>

## Basic

Put ChatTask above the [PromptInput](/components/PromptInput), so that it stays in view wherever the reader is in the [ChatLog](/components/ChatLog). Pass the plan as `steps` and the step it is at as `currentIndex`. Set `value` from 0 to 1 when you know how much is done. `detailText` is the second line, for the time that is left.

The bar opens upward into the plan. Let the log take the rest of the height, as below, and the composer stays in place. `stepText` is a line below the current step, for a step with parts.

The `action` slot holds one small [Button](/components/Button) with an `icon`. In a bar narrower than 26rem only the icon is left, so that the name of the step keeps its room, and the text becomes the tooltip. Put what is done less often, such as "Stop after this node", in the default slot at the end of the plan.

<FileSource src="/framed/ChatTask/ChatTask" />

## Status

Set `status` to `"waiting"` when the task needs the user before it can go on, and give it a button that leads to the question. The first line has the status in words. Set `titleText` to write it yourself, or in another language.

<Stack gap={5}>
  <ChatTask {steps} currentIndex={2} value={0.52} status="waiting" detailText="Two pods are still in use">
    <Button slot="action" kind="ghost" size="small" icon={Reply}>Answer</Button>
  </ChatTask>
  <ChatTask {steps} currentIndex={2} value={0.52} status="paused" detailText="Six of ten nodes are done">
    <Button slot="action" kind="ghost" size="small" icon={Play}>Resume</Button>
  </ChatTask>
  <ChatTask {steps} currentIndex={2} value={0.52} status="error" detailText="ibm-node-07 didn't come back">
    <Button slot="action" kind="ghost" size="small" icon={Renew}>Retry</Button>
  </ChatTask>
  <ChatTask {steps} currentIndex={2} status="finished" detailText="In 12 minutes, at 14:57" />
</Stack>

## Unknown progress

Leave `value` unset when you can't tell how much is done.

<ChatTask {steps} currentIndex={1} detailText="Step 2 of 3" />

## Accessibility

ChatTask is a section named by `labelText`, with a progress bar and a button that opens the plan. The plan is a list with the current step marked, and screen readers hear "Done" or "Not started" after the others. A long plan scrolls, also with the keyboard. A change to waiting, error or finished is announced. The steps in between are not, since the user is doing something else.

## Usage

| Do | Why |
| --- | --- |
| Give the result as an answer in the log, after `<ChatDivider>Since you left at 14:46</ChatDivider>` if the user was away. | The bar goes away, the answer stays. |
| Show one bar for several tasks, one that waits for the user first. | A stack of bars pushes the conversation out of view. |
| Use [InlineLoading](/components/InlineLoading) in the answer for work that takes seconds. | It is over before the answer scrolls away. |
