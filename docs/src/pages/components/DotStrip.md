---
components: ["DotStrip"]
description: Dot strip shows every value as a dot on a shared scale, so a cluster and the values far from it read at a glance in a table cell.
---

<script>
  import { DataTable, Stack } from "carbon-components-svelte";
  import { DotStrip } from "carbon-components-svelte/viz";

  const costs = [0.21, 0.24, 0.26, 0.3, 0.31, 0.33, 0.38, 0.42, 0.55, 6.4];
</script>

## Basic

Import `DotStrip` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `values` and a `label`. Dots darken where they overlap. For more than about 50 values, use [MicroHistogram](/components/MicroHistogram), which counts them into bins.

<DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} label="Response time" />

## Log scale

Set `scale` to `"log"` when values differ by a factor of ten or more. Equal distances are then equal ratios, so the small values don't collapse onto each other. Set `ticks` to draw grid lines.

<Stack gap={5}>
  <DotStrip values={costs} domain={[0.1, 10]} ticks={[0.1, 1, 10]} format={{ style: "currency", currency: "EUR" }} label="Cost per run, linear" />
  <DotStrip values={costs} domain={[0.1, 10]} ticks={[0.1, 1, 10]} scale="log" format={{ style: "currency", currency: "EUR" }} label="Cost per run, log" />
</Stack>

Zero and negative values have no position on a log scale. They are drawn as rings at the start.

## Highlight and marker

Set `highlightAbove` to draw the dots above a value larger and solid. Set `marker` to draw a line at a limit.

<DotStrip
  values={costs}
  domain={[0.1, 10]}
  ticks={[0.1, 1, 10]}
  scale="log"
  highlightAbove={1}
  marker={5}
  format={{ style: "currency", currency: "EUR" }}
  label="Cost per run"
/>

## Outside the domain

A value past either end of `domain` is clamped and drawn as a ring, so clamping is never silent. A marker outside the domain isn't drawn.

<DotStrip values={[20, 35, 40, 140]} domain={[0, 100]} label="Usage" />

## Color

Set `color` to a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Stack gap={5}>
  <DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} color="neutral" label="Response time" />
  <DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} color={3} label="Response time" />
</Stack>

## Sizes

<Stack gap={5}>
  <DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} highlightAbove={80} size="sm" label="Small" />
  <DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} highlightAbove={80} label="Medium (default)" />
  <DotStrip values={[42, 48, 51, 53, 55, 58, 61, 90]} highlightAbove={80} size="lg" label="Large" />
</Stack>

## In a data table

Share one `domain` across the rows so the positions compare.

<DataTable
  size="short"
  headers={[
    { key: "job", value: "Job" },
    { key: "costs", value: "Cost per run" },
  ]}
  rows={[
    { id: "a", job: "Nightly build", costs: [0.21, 0.24, 0.26, 0.3, 0.31, 0.33] },
    { id: "b", job: "Data export", costs: [0.8, 0.9, 1.1, 1.2, 1.4, 7.5] },
    { id: "c", job: "Report", costs: [3.1, 3.4, 3.9, 4.2] },
  ]}
>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "costs"}
      <DotStrip
        values={cell.value}
        domain={[0.1, 10]}
        ticks={[0.1, 1, 10]}
        scale="log"
        highlightAbove={5}
        format={{ style: "currency", currency: "EUR" }}
        size="sm"
        label="{row.job} cost per run"
      />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

## Accessibility

With a `label`, the graphic is announced as an image named with the label, the number of dots, their range, how many are highlighted, and the marker, such as "Cost per run: count 10, range €0.21–€6.40, highlighted 1, marker €5.00". Set `translations` to translate the words "count", "range", "highlighted", and "marker". Without one, the graphic is decorative and hidden from assistive technology.
