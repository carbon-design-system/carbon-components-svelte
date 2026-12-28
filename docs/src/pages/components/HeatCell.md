---
components: ["HeatCell", "HeatLegend"]
description: Heat cell fills the number cells of a table with steps of a color, so a pattern such as a busy season shows before the numbers are read.
---

## In a data table

Import `HeatCell` and `HeatLegend` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Put `HeatCell` in the `cell` slot of a [DataTable](/components/DataTable), and a `HeatLegend` with the same steps in words above the table.

Set `edges` to four round numbers. A value on an edge belongs to the higher step. Use the same edges for all the columns that readers compare, and don't compute them from the displayed rows: a color would then mean something else after each filter.

<FileSource src="/framed/HeatCell/HeatCellTable" />

Set `scale` to `"teal"` on a page that already uses blue.

`HeatCell` colors the table cell around it, so in a table of your own make it the direct child of the `td`. Put a link or a button inside `HeatCell`, not around it.

```svelte
<td>
  <HeatCell value={705} edges={[60, 150, 300, 600]}>
    <a href="/runs/705">705</a>
  </HeatCell>
</td>
```

## Warning

Set `scale` to `"warning"` to mark only the values at or over one edge, with an icon. All other cells stay plain.

<FileSource src="/framed/HeatCell/HeatCellWarning" />

## Change

Set `scale` to `"change"` for a difference: red is less, cyan is more, and the middle has no color. The two `edges` count away from zero in both directions, so `[1, 6]` leaves values between −1 and 1 plain. The default text always has a sign.

<FileSource src="/framed/HeatCell/HeatCellChange" />

## Accessibility

The number always stays, and it is what screen readers and forced colors show. A `null` value shows a dash without a fill, read as `noValueText`.
