---
components: ["UnitChart"]
description: Unit chart shows a number as one square per item, gray up to the usual number and blue beyond it, so an unusual count stands out before it is read.
---

<script>
  import { DataTable, Stack } from "carbon-components-svelte";
  import { UnitChart } from "carbon-components-svelte/viz";

  const headers = [
    { key: "repair", value: "Repair" },
    { key: "usual", value: "Against the usual number" },
    { key: "count", value: "Payments", align: "end" },
  ];

  const rows = [
    { id: "bic-added", repair: "BIC added", count: 402, usual: 390 },
    { id: "bic-replaced", repair: "BIC replaced", count: 311, usual: 4 },
    { id: "letters", repair: "Letters replaced", count: 124, usual: 131 },
    { id: "name", repair: "Name shortened", count: 47, usual: 52 },
    { id: "purpose", repair: "Purpose added", count: 31, usual: 28 },
  ];
</script>

## Basic

Import `UnitChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `value` to the number of items and `usual` to how many are usual. The squares fill the width.

<UnitChart value={311} usual={4} label="Payments with a replaced BIC" />

A chart works up to about 2,000 items. Beyond that, use [ComparisonBar](/components/ComparisonBar). For parts of a total, use [WaffleChart](/components/WaffleChart).

## Fewer than usual

With fewer items than `usual`, the remaining places are left empty.

<UnitChart value={9} usual={28} columns={14} label="Payments with a purpose added" />

## In a table

Set `columns` to the most squares in a row. Charts with the same `columns` compare by height. Where a full row doesn't fit, fewer squares stand in a row and they keep their size.

Leave out `label` when the number is in the next cell. The chart is then hidden from screen readers.

<DataTable {headers} {rows}>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "usual"}
      <UnitChart value={row.count} usual={row.usual} columns={48} size="sm" />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

## Not done yet

Set `hollow` to the number of items that were undone or aren't done yet. They come last, as outlines. Set it to `true` for all of them.

<UnitChart
  value={297}
  hollow={241}
  columns={30}
  label="New cards at Crédit Lumière"
  translations={{ hollow: "not sent yet" }}
/>

## Groups of ten

Set `grouped` to leave a gap after every ten squares and ten rows, so a full block is a hundred.

<UnitChart value={297} columns={30} grouped label="New cards" />

## Sizes

The squares are 8 pixels by default. Set `size` to `"sm"` for 4 pixels or `"lg"` for 12.

<Stack gap={5}>
  <UnitChart size="sm" value={40} usual={28} columns={14} label="Small" />
  <UnitChart value={40} usual={28} columns={14} label="Medium" />
  <UnitChart size="lg" value={40} usual={28} columns={14} label="Large" />
</Stack>
