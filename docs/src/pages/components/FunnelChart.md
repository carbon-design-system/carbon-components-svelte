---
components: ["FunnelChart"]
description: Funnel chart draws the stages of a process as one tapered silhouette, with each stage's value and conversion beside it.
---

<script>
  import { Button } from "carbon-components-svelte";
  import { FunnelChart } from "carbon-components-svelte/viz";

  const stages = [
    { id: "visit", label: "Visitors", value: 10000 },
    { id: "signup", label: "Signup", value: 6000 },
    { id: "activate", label: "Activated", value: 3000 },
    { id: "paid", label: "Paid", value: 900 },
  ];

  let selected;
</script>

## Basic

Import `FunnelChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

`FunnelChart` is [FunnelBars](/components/FunnelBars) with a visible title, a tapered shape, and larger rows, and it takes the same props and events. Use `FunnelBars` directly for custom cells through its slots, or for a dense list where the silhouette does not matter.

Pass `stages` and a `title`. Each stage keeps its honest width for most of its height, then slopes to meet the next one, so the stages read as one funnel without distorting the numbers.

<FunnelChart {stages} title="Signup funnel" />

## Rates

`rate` defaults to `"overall"`, the conversion from the first stage. Set it to `"step"`, `"both"`, or `"none"`.

<FunnelChart {stages} title="Signup funnel" rate="both" />

## Highlight

Set `highlight` to `"largest-drop"`, or to a stage id, to flag a stage with an icon and a color.

<FunnelChart {stages} title="Signup funnel" rate="step" highlight="largest-drop" />

## Shape

Set `shape` to `"bars"` for centered bars with no slopes between them.

<FunnelChart {stages} title="Signup funnel" shape="bars" />

## Color and size

Set `color` for every stage, or give a stage its own `color`. `size` is `"sm"`, `"md"`, or `"lg"`, the default.

<FunnelChart {stages} title="Signup funnel" color={3} size="md" />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `stages`, the funnel says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<FunnelChart loading title="Signup funnel" />

<FunnelChart error title="Signup funnel">
  <svelte:fragment slot="error">
    Could not load the funnel
    <Button kind="ghost" size="small">Try again</Button>
  </svelte:fragment>
</FunnelChart>

## Selectable

Set `selectable` to put a toggle button in each row. Bind `selected` or listen for `select`.

<FunnelChart {stages} title="Pick a stage" selectable bind:selected />

## Accessibility

The funnel is a table: its caption is the title followed by the overall conversion, each stage is a row header, and the visually hidden column headers name the value and the rates. The shapes are hidden from assistive technology because the cells carry the same numbers. The visible title is hidden from it too, since the caption already says it. When `selectable`, the row buttons share one tab stop and the arrow keys move between them.
