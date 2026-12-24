---
components: ["ChatSteps"]
description: Chat steps show what an assistant did before it answered, in one line that says what happens now and opens to all the steps.
keywords: ["agent", "tool calls", "progress", "AI", "reasoning"]
---

<script>
  import { ChatSteps } from "carbon-components-svelte";

  const steps = [
    { id: "events", text: "Read the events of watsonx-prod", duration: 1400 },
    { id: "memory", text: "Read the memory of 12 nodes", duration: 72_000 },
  ];
</script>

## Basic

Put ChatSteps before the text of an assistant's [ChatMessage](/components/ChatLog), and pass the `steps` in order. Once the work is done, the line says how many there were, how long they took and how many failed. Press it to see each step.

The default slot is what a step opens to, such as its request and the result, and gets the `step`. Any other property of a step, such as `output` here, comes with it. Without the slot, steps don't open.

Set a step's `status` to `"error"` when it failed, and say what that means in `note`. The line then has a warning sign instead of a checkmark, because the answer goes on.

<FileSource src="/framed/ChatSteps/ChatSteps" />

## While it works

Set `running` until the assistant has finished its steps, and add each step as it starts. The last one is the current step, and the line shows its `activeText`, such as "Reading the memory of 12 nodes". The line keeps its place and height from the first step to the last, so nothing below it moves. It starts closed and stays as the reader left it.

Set `duration` when a step is done, in milliseconds. A step without one shows no time.

<FileSource src="/framed/ChatSteps/ChatStepsRunning" />

## Groups

An assistant often does the same thing many times. Give those steps the same `group`: more than three in a row show as one. Set `groupText` to write its text, such as "Read 12 runbooks". A step that failed, the current one, and a step that the reader opened are never put in a group.

The text of the group already has the verb, so give each step a `name` for the list inside, such as "rerank" for "Read the runbook of rerank". A step without one shows its `text`. The list starts with five steps and a button for the rest, and only shows a time of two seconds or more.

<FileSource src="/framed/ChatSteps/ChatStepsGroups" />

## Translations

Every text is a prop. Set `startingText` and `failedText`. `summaryText`, `durationText`, `groupText` and `showMoreText` are functions, so a translation controls the word order and plurals.

<ChatSteps
  {steps}
  durationText={(duration) => `${Math.round(duration / 1000)} Sek.`}
  summaryText={({ count, duration }) => `${count} Schritte in ${Math.round(duration / 1000)} Sek.`}
/>

## Accessibility

The line and the steps are buttons that say whether they are open, and the steps are a list. While `running`, screen readers hear the current step at most every five seconds, so short steps don't talk over each other, and the summary at the end. A step that failed is read as "Failed" before its text. The button that shows the rest of a group moves the focus to the first step it adds. The spinner stands still when reduced motion is preferred.

## Usage

| Do | Why |
| --- | --- |
| Write a step as something the assistant did, such as "Read the memory of 12 nodes". | Readers can check it, which they can't do with a model's reasoning. |
| Use [InlineLoading](/components/InlineLoading) when there is only one thing to wait for. | A line that opens to one step has nothing more to say. |
| Use a [Timeline](/components/Timeline) for the history of a thing. | ChatSteps is part of an answer, and folds away once it is there. |
