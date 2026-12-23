---
components: ["CellGraphic", "ScaleHeader"]
description: Cell graphic puts a small line or bar next to a number in a table, so a column shows what is large, over a limit or going up.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { CellGraphic } from "carbon-components-svelte/viz";
</script>

## In a data table

Import `CellGraphic` and `ScaleHeader` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Put `CellGraphic` in the `cell` slot of a [DataTable](/components/DataTable) and `ScaleHeader` in the `cellHeader` slot, with the same props, so the scale under the column name is the one the bars use. Lines are higher in taller rows. Below 672px, only the numbers show.

<FileSource src="/framed/CellGraphic/CellGraphicTable" />

## Kinds

Set `kind` by the question the column answers. The number is always written, so the graphic never carries the value alone.

### Trend

Is it going up? Pass `values`; the number is the last one, unless you set `value`. Each line has its own range, but never less than a quarter of its middle value, so a change of 1% stays small. Compare the shapes of two lines, not their heights.

<Stack gap={3}>
  <CellGraphic kind="trend" values={[4200, 4150, 4300, 4280, 4210, 4260]} />
  <CellGraphic kind="trend" values={[1200, 1350, 1700, 2600, 3900, 5200]} />
</Stack>

### Share

How much of the whole? Set `max` to the end of the scale. A share that rounds to nothing reads `<1%`, not `0%`.

<Stack gap={3}>
  <CellGraphic value={0.26} max={0.3} format={{ style: "percent" }} />
  <CellGraphic value={0.004} max={0.3} format={{ style: "percent" }} />
</Stack>

### Target

Is it within budget? Set `target` to the limit. Past it, the bar and the number are red, and a screen reader hears `overText`.

<Stack gap={3}>
  <CellGraphic kind="target" value={0.95} target={1} max={1.5} format={{ style: "percent" }} />
  <CellGraphic kind="target" value={1.3} target={1} max={1.5} format={{ style: "percent" }} />
</Stack>

### Change

What changed? The bar starts at zero in the middle. It has one color for both directions, since more is not good or bad by itself.

<Stack gap={3}>
  <CellGraphic kind="change" value={0.055} max={0.06} format={{ style: "percent", maximumFractionDigits: 1 }} />
  <CellGraphic kind="change" value={-0.021} max={0.06} format={{ style: "percent", maximumFractionDigits: 1 }} />
</Stack>

## Width of the number

The graphic starts 16px after the number. Set `numberWidth` to the room the longest number in the column needs, in the cells and in `ScaleHeader`, so the graphics line up.

<Stack gap={3}>
  <CellGraphic kind="trend" values={[980000, 1020000, 1190000, 1240500]} numberWidth="4.5rem" />
  <CellGraphic kind="trend" values={[7200, 6900, 7100, 6400]} numberWidth="4.5rem" />
</Stack>

## Only the number

Set `hideGraphic` to `true` on both when a table is narrow on a wide page, such as in a side panel.

<CellGraphic value={0.26} max={0.3} format={{ style: "percent" }} hideGraphic />

## Accessibility

A screen reader reads the number and skips the graphic and the scale. Set `description` to say what only the graphic shows, such as the highest value of a trend.
