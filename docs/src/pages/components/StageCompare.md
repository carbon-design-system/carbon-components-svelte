---
components: ["StageCompare"]
description: Stage compare puts two runs of the same job on one scale and joins each stage with itself, to show which stage made the second run faster or slower.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { StageCompare } from "carbon-components-svelte/viz";

  const builds = [
    {
      id: 4,
      label: "Run 4",
      stages: [
        { id: "install", label: "Install", value: 47 },
        { id: "lint", label: "Lint", value: 8 },
        { id: "test", label: "Test", value: 48 },
        { id: "deploy", label: "Deploy", value: 53 },
      ],
    },
    {
      id: 5,
      label: "Run 5",
      stages: [
        { id: "install", label: "Install", value: 38 },
        { id: "lint", label: "Lint", value: 8 },
        { id: "test", label: "Test", value: 24 },
        { id: "deploy", label: "Deploy", value: 55 },
      ],
    },
  ];

  const orders = [
    {
      id: "mon",
      label: "Mon",
      stages: [
        { id: "pick", label: "Pick", value: 12 },
        { id: "pack", label: "Pack", value: 30 },
        { id: "load", label: "Load", value: 8 },
      ],
    },
    {
      id: "tue",
      label: "Tue",
      stages: [
        { id: "pick", label: "Pick", value: 12 },
        { id: "check", label: "Check", value: 9 },
        { id: "pack", label: "Pack", value: 35 },
        { id: "load", label: "Load", value: 8 },
      ],
    },
  ];

  const minutes = (value) => `${value} min`;

  let selected = "deploy";
</script>

## Basic

Import `StageCompare` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `data` to two runs, the earlier one first. A band joins each stage of the first run with the same stage of the second. A band that gets narrower is time saved, and its text says how much. The stage that changed most has the color.

`format` writes the values, the changes, and the totals. A name that doesn't fit its stage is left out, not cut. The pointer shows it after a moment.

<StageCompare data={builds} label="Build time" format={minutes} />

To compare counts from stage to stage, such as visitors and signups, use [FunnelCompare](/components/FunnelCompare). For the parts of one run, use [StackedBar](/components/StackedBar), or [SpanWaterfall](/components/SpanWaterfall) when some of them overlap.

## Different stages

Stages are matched by `id`. One that only a single run has ends in a point.

<StageCompare data={orders} label="Time to get an order out" format={minutes} />

## Highlight

Set `highlight` to the ids of the stages to color. Pass an empty array for none.

<StageCompare data={builds} highlight={["install"]} label="Build time" format={minutes} />

## Selectable

Set `selectable` to make the stages buttons. Bind `selected`, or listen for `select`, whose detail has the stage, both values, and the change. Pressing the selected stage clears the selection.

<StageCompare data={builds} selectable bind:selected label="Build time" format={minutes} />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without two runs, the comparison says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={7}>
  <StageCompare loading label="Build time" />
  <StageCompare error label="Build time" />
  <StageCompare label="Build time" />
</Stack>

## Accessibility

Screen readers read a table with a row for each stage, both runs, the change, and the totals. `label` is its caption. Set `translations` to translate its headers.

With `selectable`, each stage is a button named with its run, value, and change. The buttons are one tab stop. The arrow keys move along a run and between the two.
