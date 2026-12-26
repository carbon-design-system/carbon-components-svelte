---
components: ["ShareOfTotal"]
description: Share of total shows one part of a whole as a filled track and a percentage, sized for a table cell or a sentence.
---

<script>
  import { DataTable, Stack } from "carbon-components-svelte";
  import { ShareOfTotal } from "carbon-components-svelte/viz";
</script>

## Basic

Import `ShareOfTotal` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for one part of a whole. [Meter](/components/Meter) shows usage against a capacity instead, with a label and thresholds.

Pass `value` and `total`. Set `label` to name the graphic for screen readers; the share is added to it.

<ShareOfTotal value={380} total={1000} label="Enterprise share of revenue" />

## Text

Set `suffix` to change the text after the percentage, or to an empty string for none. Set `hideValue` to drop the text. Set `fractionDigits` for more precision. A small part reads `<1%`, not `0%`, and a part just short of the whole `>99%`.

<Stack gap={5}>
  <ShareOfTotal value={380} total={1000} suffix="of revenue" label="Enterprise" />
  <ShareOfTotal value={380} total={1000} suffix="" label="Enterprise" />
  <ShareOfTotal value={380} total={1000} hideValue label="Enterprise" />
  <ShareOfTotal value={1} total={3} fractionDigits={1} label="One third" />
  <ShareOfTotal value={640} total={182957} label="Refunds" />
</Stack>

## Color

Set `color` to a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Stack gap={5}>
  <ShareOfTotal value={92} total={100} color="success" suffix="passing" label="Tests" />
  <ShareOfTotal value={38} total={100} color={3} label="Enterprise" />
</Stack>

## Sizes

<Stack gap={5}>
  <ShareOfTotal value={38} total={100} size="sm" label="Small" />
  <ShareOfTotal value={38} total={100} label="Medium (default)" />
  <ShareOfTotal value={38} total={100} size="lg" label="Large" />
</Stack>

## Full width

Set `fullWidth` to fill the parent instead of the fixed 6rem track. Bars below each other keep one track length, so their fills compare.

<Stack gap={3}>
  <ShareOfTotal fullWidth value={450} total={1000} suffix="" label="Team" />
  <ShareOfTotal fullWidth value={380} total={1000} suffix="" label="Enterprise" />
  <ShareOfTotal fullWidth value={70} total={1000} suffix="" label="Free" />
</Stack>

## In a data table

The column header names the numbers, so the cells need no `label`.

<DataTable
  size="short"
  headers={[
    { key: "plan", value: "Plan" },
    { key: "revenue", value: "Share of revenue" },
  ]}
  rows={[
    { id: "a", plan: "Enterprise", revenue: 380 },
    { id: "b", plan: "Team", revenue: 450 },
    { id: "c", plan: "Free", revenue: 170 },
  ]}
>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "revenue"}
      <ShareOfTotal value={cell.value} total={1000} size="sm" suffix="" />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

## Accessibility

With a `label`, a screen reader announces an image named with the label and the share, such as "Enterprise share of revenue: 38% of total", also when `hideValue` is set. Without one, it reads the text next to the bar. With neither, the graphic is decorative and hidden from assistive technology.
