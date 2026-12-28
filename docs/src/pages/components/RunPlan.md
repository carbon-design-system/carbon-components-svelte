---
components: ["RunPlan"]
description: Run plan shows the steps of a job in progress, with what runs at the same time, what goes round again, and how far it is.
---

<script>
  import { Button, UserAvatar } from "carbon-components-svelte";
  import { RunPlan } from "carbon-components-svelte/viz";

  /** @type {import("carbon-components-svelte/viz").RunPlanNode} */
  const release = {
    type: "sequence",
    children: [
      { id: "build", label: "Build", secondaryLabel: "3 min", status: "complete" },
      {
        type: "parallel",
        children: [
          { id: "unit", label: "Unit tests", secondaryLabel: "2 min", status: "complete" },
          { id: "browser", label: "Browser tests", secondaryLabel: "118 of 340", status: "active" },
          { id: "size", label: "Bundle size", secondaryLabel: "Skipped", status: "stopped" },
        ],
      },
      { id: "staging", label: "Staging" },
      { id: "release", label: "Release" },
    ],
  };

  /** @type {import("carbon-components-svelte/viz").RunPlanNode} */
  const repair = {
    type: "sequence",
    children: [
      { id: "report", label: "Read report", status: "complete" },
      {
        type: "loop",
        max: 3,
        value: 1,
        children: [
          { id: "change", label: "Change code", status: "complete" },
          { id: "test", label: "Run tests", status: "active" },
        ],
      },
      { id: "request", label: "Open request" },
    ],
  };

  /** @type {import("carbon-components-svelte/viz").RunPlanNode} */
  const incident = {
    type: "group",
    label: "Checkout is down",
    secondaryLabel: "02:14, 9 min",
    children: [
      { id: "alarm", label: "Alarm", secondaryLabel: "Done 02:05", status: "complete" },
      {
        type: "parallel",
        children: [
          { id: "logs", label: "Logs", secondaryLabel: "Certificate ended", status: "complete" },
          { id: "changes", label: "Changes", secondaryLabel: "None since Friday", status: "complete" },
        ],
      },
      { id: "fix", label: "Fix", secondaryLabel: "Waits for Ada", status: "active" },
    ],
  };

  /** @type {string | number | undefined} */
  let selected = "logs";
</script>

## Basic

Import `RunPlan` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `plan` to a tree. A `"sequence"` runs its children after each other, and a `"parallel"` at the same time. A node without a `type` is a step, with an `id`, a `label` and a `status`: `"incomplete"`, `"active"`, `"waiting"`, `"complete"`, `"invalid"` or `"stopped"`.

A line is heavy where the run went, and thin where it still has to go. Nothing goes on from a stopped step, so its line ends there and the others don't wait for it.

<RunPlan label="Release 4.2" plan={release} />

A `"waiting"` step has started and can't go on by itself, for example until another file arrives. The line to it is heavy, and the line on is thin.

A tree can't say that a step needs two others from different branches. For steps that a person goes through one by one, use [ProgressIndicator](/components/ProgressIndicator). For when each step ran, use [SpanWaterfall](/components/SpanWaterfall).

## Loops

A `"loop"` can go back to its first step. Set `max` to the most rounds it can take, and `value` to the times it went back. Each square is a round.

<RunPlan label="Repair" plan={repair} />

## Groups and pictures

A `"group"` draws a named field around its children. The default slot replaces the icon of a step. A stopped step then has a square after it, since its icon no longer says so. The `group` slot draws a picture before the name of a group.

<RunPlan label="Incident" plan={incident} let:step>
  <UserAvatar size="md" name={step.label} imageDescription="" />
  <UserAvatar slot="group" let:group size="md" name={group.label} imageDescription="" />
</RunPlan>

## Highlight

Set `highlight` to the ids of steps to give a strong frame, for example what is new since the last run. Their status and the lines stay as they are. Say in the text around the plan what the frame means, because screen readers don't read it.

<RunPlan label="Repair" plan={repair} highlight={["change"]} />

## Vertical

Set `vertical` to run from top to bottom, such as on a phone. Steps at the same time stand side by side.

<RunPlan label="Release 4.2" plan={release} vertical />

## Selectable

Set `selectable` to make the steps buttons. Bind `selected`, or listen for `select`. Pressing the selected step clears the selection.

The plan is one tab stop. The arrow keys move between steps, and `Home` and `End` go to the first and the last one.

<RunPlan label="Incident" plan={incident} selectable bind:selected />

## Loading

<RunPlan label="Release 4.2" loading />

## Error

Set `errorText` for the text, or use the `error` slot to add a way out.

<RunPlan label="Release 4.2" error>
  <svelte:fragment slot="error">
    Could not load this plan
    <Button kind="ghost" size="small">Try again</Button>
  </svelte:fragment>
</RunPlan>

## Empty

<RunPlan label="Release 4.2" emptyText="Nothing planned" />
