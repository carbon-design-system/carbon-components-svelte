---
components: ["StepGrid"]
description: Step grids show how far each of many items is in the same few steps, so the ones stopped in the middle stand out.
keywords: ["rollout", "batch", "agent", "progress"]
---

<script>
  import { StepGrid } from "carbon-components-svelte";

  const steps = [
    { id: "backup", text: "Back up" },
    { id: "update", text: "Update" },
    { id: "restart", text: "Restart" },
  ];
  const items = [
    { id: "web-01", shares: [1, 1, 1] },
    { id: "web-02", shares: [1, 1, 1] },
    { id: "web-03", shares: [1, 1, 1] },
    { id: "web-04", shares: [1, 1, 0] },
    { id: "db-01", shares: [1, 0.6, 0] },
    { id: "db-02", shares: [0.3, 0, 0] },
    { id: "cache-01", shares: [0, 0, 0] },
    { id: "cache-02", shares: [0, 0, 0] },
  ];
</script>

## Basic

Give each item a share from 0 to 1 for each of the `steps`. A full square is done, a partly filled one is in the middle, and an empty one hasn't begun.

<StepGrid labelText="Servers" {items} {steps} />

The grid is a picture. Each row is one image for screen readers, such as "Update: 4 done, 1 partly done, 3 not begun". Set `stepDescription` to change or translate the text, and list the items below the grid.

A column needs about 6 pixels, so a wide page fits up to 160 items. Where columns get too narrow for squares, each row turns into one band. For more items, use a [ProgressBar](/components/ProgressBar) or a [StackedBar](/components/StackedBar) for each step.

## Groups

Set `groups` to put a name and a number over neighboring items. Pressing one selects it, and pressing it again clears it. Bind to `selectedGroupId` to show its items below the grid. Items stand in the order of the groups.

<FileSource src="/framed/StepGrid/StepGridGroups" />

## Proposed change

Set `box` to the items and steps that a proposed action would change. Leave out what can't be taken back. Say the same in text next to the action, because the box is hidden from screen readers.

<StepGrid
  labelText="Servers to update again"
  {items}
  {steps}
  box={{ itemIds: ["web-04", "db-01", "db-02"], stepIds: ["update", "restart"] }}
/>
