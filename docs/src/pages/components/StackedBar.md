---
components: ["StackedBar"]
description: Stacked bar shows the parts of a whole as one horizontal bar, small enough for a table cell or KPI card.
---

<script>
  import { DataTable, Stack } from "carbon-components-svelte";
  import { StackedBar } from "carbon-components-svelte/viz";

  const devices = [
    { id: "desktop", label: "Desktop", value: 5200 },
    { id: "mobile", label: "Mobile", value: 3100 },
    { id: "tablet", label: "Tablet", value: 1100 },
    { id: "tv", label: "TV", value: 400 },
    { id: "watch", label: "Watch", value: 200 },
  ];

  const status = [
    { id: "passed", label: "Passed", value: 182, color: "success" },
    { id: "failed", label: "Failed", value: 9, color: "error" },
    { id: "skipped", label: "Skipped", value: 14, color: "neutral" },
  ];

  const disk = [
    { id: "used", label: "Used", value: 318 },
    { id: "expected", label: "Expected by Friday", value: 74, color: 3 },
  ];

  let selected;
</script>

## Basic

Import `StackedBar` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `data` and a `label`. Each part and its share is appended to the accessible name.

<StackedBar data={devices} label="Sessions by device" />

## Labels

Set `labels` to `"below"` to list the parts under the bar.

<StackedBar data={devices} labels="below" label="Sessions by device" />

### Values

Set `valueType` to `"value"` to write values instead of shares. `format` takes `Intl.NumberFormat` options or a function.

<StackedBar data={devices} labels="below" valueType="value" label="Sessions by device" />

## Share of a whole

The parts fill the bar. Set `max` when they are a share of something larger, such as the size of a disk: shares are of `max`, and the rest of the track stays empty. Set `restLabel` to name the rest in the labels and to screen readers. Parts that add up to more than `max` fill the bar.

<StackedBar
  data={disk}
  max={512}
  restLabel="Free"
  labels="below"
  valueType="value"
  format={{ style: "unit", unit: "gigabyte" }}
  label="Disk of db-fra-02"
/>

## Folding

Set `maxSegments` to fold the parts past the limit into one neutral segment. Parts keep their input order, so sort by value first to fold the smallest.

<StackedBar data={devices} labels="below" maxSegments={3} label="Sessions by device" />

## Color

Parts take colors that stay apart for color-blind people. Set `palette` to a number to use one of Carbon's prescribed groups instead, such as `1` to match Carbon Charts, or give a part its own `color`: a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Stack gap={6}>
  <StackedBar data={devices} labels="below" palette={2} label="Sessions by device" />
  <StackedBar data={status} labels="below" valueType="value" label="Test results" />
</Stack>

Set `highlight` to the ids of the parts that matter to turn the rest gray.

<StackedBar data={devices} labels="below" highlight={["mobile"]} label="Sessions by device" />

## Sizes

<Stack gap={5}>
  <StackedBar data={devices} size="sm" label="Small bar" />
  <StackedBar data={devices} label="Medium bar (default)" />
  <StackedBar data={devices} size="lg" label="Large bar" />
</Stack>

## Selectable

Set `selectable` to make each segment a toggle button. Bind `selected` or listen for `select`. Activating the selected segment clears the selection. The strip is one press area: a press beside a mark picks the nearest one, and a finger can slide along it, with the name of the mark above the finger.

<StackedBar data={devices} labels="below" selectable bind:selected label="Sessions by device" />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the chart says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={5}>
  <StackedBar loading labels="below" label="Sessions by device" />
  <StackedBar error label="Sessions by device" />
  <StackedBar data={[]} emptyText="No sessions yet" label="Sessions by device" />
</Stack>

## In a data table

<DataTable
  size="short"
  headers={[
    { key: "suite", value: "Suite" },
    { key: "results", value: "Results" },
  ]}
  rows={[
    { id: "a", suite: "Unit", results: status },
    { id: "b", suite: "End to end", results: [
      { id: "passed", label: "Passed", value: 40, color: "success" },
      { id: "failed", label: "Failed", value: 12, color: "error" },
      { id: "skipped", label: "Skipped", value: 3, color: "neutral" },
    ] },
  ]}
>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "results"}
      <StackedBar data={cell.value} size="sm" label="{row.suite} results" />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

## Accessibility

With a `label`, the bar is announced as an image named with the label and every part, such as "Sessions by device: Desktop 52%, Mobile 31%". Without a label or visible labels it is hidden from assistive technology. When `selectable`, the bar is a group of toggle buttons with arrow key navigation and a single tab stop. Segments are separated by a gap so neighbors stay distinct without relying on color.
