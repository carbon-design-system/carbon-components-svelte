---
components: ["StepLine", "StepLineHeader"]
description: Step lines show where each row of a table is in the same few steps, with the names of the steps once in the header.
keywords: ["progress", "workflow", "approval", "status"]
---

<script>
  import { Stack, StepLine } from "carbon-components-svelte";

  /** @type {{ state: "complete" | "current" | "incomplete"; text?: string }[]} */
  const sent = [
    { state: "complete" },
    { state: "complete" },
    { state: "current", text: "15 days" },
    { state: "incomplete" },
  ];
</script>

## Basic

Give each step a `state`: `"complete"`, `"current"` or `"incomplete"`. Set `text` for a time or a count beside its mark. Say all of it in words with `labelText`, which screen readers read in place of the marks.

<StepLine labelText="Waiting for the bank for 15 days, step 3 of 4" steps={sent} />

The line isn't interactive. For the steps of one thing somebody is doing now, use a [ProgressIndicator](/components/ProgressIndicator).

## In a table

Put a `StepLine` in a column of a [DataTable](/components/DataTable) and a `StepLineHeader` with the names in its header. Both share the width of the column, so each name stands over its marks.

<FileSource src="/framed/StepLine/StepLineTable" />

Only the step a row is in has a color. For a row that is over, set the last state to `"success"` or `"error"`. Set `icon` to replace the mark of a step.

## People

Set `person` to put an avatar in place of the mark. The one who is asked has a ring, and who comes later is dashed. Set `compact` to put the steps close together when they have no header.

<Stack gap={5}>
  <StepLine
    compact
    labelText="Jan Hofer is asked, Mia Hahn comes next"
    steps={[
      { state: "complete", person: { name: "Anna Conti" } },
      { state: "current", person: { name: "Jan Hofer" } },
      { state: "incomplete", person: { name: "Mia Hahn" } },
    ]}
  />
  <StepLine
    compact
    labelText="Anna Conti said no"
    steps={[
      { state: "complete", person: { name: "Theo Zeller" } },
      { state: "error", person: { name: "Anna Conti" } },
    ]}
  />
</Stack>

The color of an avatar is picked from the name. Set `backgroundColor` on `person` to choose it.
