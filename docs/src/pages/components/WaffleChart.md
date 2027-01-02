---
components: ["WaffleChart"]
description: Waffle chart shows the parts of a whole as a grid of cells, one per percent, which reads more exactly than a pie.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { WaffleChart } from "carbon-components-svelte/viz";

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

  let selected;
</script>

## Basic

Import `WaffleChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Ten by ten cells make each one a percent, so a part's size can be counted, where a pie or a donut makes the reader estimate an angle. It takes the same `data` as [StackedBar](/components/StackedBar), which suits a table cell better.

Pass `data` as parts with an `id`, a `label`, and a `value`. Cells are handed out so they add up to the grid exactly, by largest remainder, and a part above zero always gets at least one cell. They fill column by column from the bottom left, so each part is one block.

<WaffleChart data={devices} label="Sessions by device" />

## Legend

The legend lists each part with its share. Set `valueType` to `"value"` to write the value instead, and `format` to say how. Set `legend` to `false` to drop it.

<Stack gap={6}>
  <WaffleChart data={devices} valueType="value" label="Sessions by device" />
  <WaffleChart data={devices} legend={false} label="Sessions by device" />
</Stack>

## Grid

Set `rows` and `columns` for another grid. Five by four makes each cell five percent. `maxSegments` folds the parts past the limit into one, so sort by value first to fold the smallest.

<Stack gap={6}>
  <WaffleChart data={devices} rows={4} columns={5} size="lg" maxSegments={3} label="Sessions by device" />
  <WaffleChart data={devices} rows={5} columns={20} size="sm" label="Sessions by device" />
</Stack>

## Color

Parts take colors that stay apart for color-blind people. Set `palette` to a number to use one of Carbon's prescribed groups instead, such as `1` to match Carbon Charts, or give a part its own `color`: a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Stack gap={6}>
  <WaffleChart data={devices} palette={2} label="Sessions by device" />
  <WaffleChart data={status} valueType="value" label="Test results" />
</Stack>

Set `highlight` to the ids of the parts that matter to turn the rest gray.

<WaffleChart data={devices} highlight={["mobile"]} label="Sessions by device" />

## Selectable

Set `selectable` to make each legend entry a toggle that lights up its cells and dims the rest. Bind `selected` or listen for `select`. Activating the selected entry clears the selection.

<WaffleChart data={devices} selectable bind:selected label="Sessions by device" />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the chart says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack orientation="horizontal" gap={7} wrap="wrap">
  <WaffleChart loading label="Sessions by device" />
  <WaffleChart error label="Sessions by device" />
  <WaffleChart data={[]} label="Sessions by device" />
</Stack>

## Accessibility

With a `label`, the chart is announced as an image named with the label and every part, such as "Sessions by device: Desktop 52%, Mobile 31%", and the legend is hidden so nothing is read twice. Without a label the legend stands in. Without either, the chart is decorative. When `selectable`, it is a group of toggle buttons with arrow key navigation and a single tab stop. Cells are separated by a gap, so parts stay distinct without relying on color.
