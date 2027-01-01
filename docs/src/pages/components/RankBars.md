---
components: ["RankBars"]
description: Rank bars list items in order of value, with a number, a label, a bar, and a value on each row.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { RankBars } from "carbon-components-svelte/viz";

  const browsers = [
    { id: "edge", label: "Edge", value: 5200 },
    { id: "chrome", label: "Chrome", value: 64100 },
    { id: "firefox", label: "Firefox", value: 3900 },
    { id: "safari", label: "Safari", value: 18700 },
    { id: "opera", label: "Opera", value: 2100 },
    { id: "samsung", label: "Samsung Internet", value: 2600 },
  ];

  const stages = [
    { id: "lint", label: "Lint", value: 12 },
    { id: "build", label: "Build", value: 95 },
    { id: "test", label: "Test", value: 240, color: "error" },
    { id: "deploy", label: "Deploy", value: 48 },
  ];

  const stops = [
    { id: "press", label: "Press 4", value: 14, marker: 6, color: "error" },
    { id: "welder", label: "Welder 2", value: 9, marker: 10 },
    { id: "oven", label: "Oven", value: 5, marker: 4 },
    { id: "packer", label: "Packer", value: 2, marker: 3 },
  ];

  let selected;
</script>

## Basic

Import `RankBars` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `data` and a `label`. Rows are sorted by value and numbered from 1. Bar length is relative to the largest row.

<RankBars data={browsers} label="Sessions by browser" />

## Top rows

Set `top` to keep the first rows. Add `other` to fold the rest into one unranked row.

<Stack gap={7}>
  <RankBars data={browsers} top={3} label="Top 3 browsers" />
  <RankBars data={browsers} top={3} other label="Top 3 browsers and the rest" />
</Stack>

## Values

Set `valueType` to `"percent"` to write each row's share of the total of every item, folded or not.

Numbers are exact by default. `format` takes `Intl.NumberFormat` options, such as `{ notation: "compact" }`, or a function.

<Stack gap={7}>
  <RankBars data={browsers} top={3} other valueType="percent" label="Browser share" />
  <RankBars
    data={browsers}
    top={3}
    format={{ notation: "compact" }}
    label="Sessions by browser, rounded"
  />
  <RankBars
    data={stages}
    format={(value) => `${value}s`}
    label="Pipeline stages by duration"
  />
</Stack>

## Usual value

Give an item a `marker` to compare its value with another one, such as the one of a usual day. `markerText` says what the mark is. The longest bar or the farthest mark sets the scale. The folded row has a mark when all of its items do.

<RankBars data={stops} markerText="Usual day" label="Stops today by machine" />

## Order

Set `sort` to `"none"` to keep the input order, and `hideRank` to drop the numbers. Together they make a plain labeled bar list.

<RankBars data={stages} sort="none" hideRank format={(value) => `${value}s`} label="Pipeline stages in order" />

## Color

Set `color` to a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color. An item's own `color` wins. The folded row is always neutral.

<RankBars data={browsers} top={3} other color={3} label="Browser share" />

Set `highlight` to the ids of the items that matter to turn the rest gray.

<RankBars data={browsers} highlight={["edge"]} label="Browser share" />

## Sizes

<Stack gap={7}>
  <RankBars data={browsers} top={3} size="sm" label="Small" />
  <RankBars data={browsers} top={3} label="Medium (default)" />
  <RankBars data={browsers} top={3} size="lg" label="Large" />
</Stack>

## Selectable

Set `selectable` to put a toggle button in each row. Bind `selected` or listen for `select`. `hover` fires as the pointer or focus moves between rows.

<RankBars data={browsers} top={4} selectable bind:selected label="Pick a browser" />

## Links

Give an item an `href` to link its label.

<RankBars
  data={[
    { id: "a", label: "/pricing", value: 8200, href: "#" },
    { id: "b", label: "/docs", value: 6100, href: "#" },
    { id: "c", label: "/blog", value: 1900, href: "#" },
  ]}
  label="Top pages"
/>

## Long names

A name is cut after 192 pixels, so the bars keep their room, and its `title` has all of it. In a box of 320 pixels or less, the name is on a line above its bar. Fill the `label` slot to write it another way.

<RankBars
  data={[
    { id: "a", label: "accounts-db-europe-west-primary-replica", value: 8200 },
    { id: "b", label: "search", value: 6100 },
  ]}
  label="Queries by service"
/>

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the chart says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={7}>
  <RankBars loading top={3} label="Top 3 browsers" />
  <RankBars error label="Top 3 browsers" />
</Stack>

## Accessibility

The list is a table: the `label` is its caption, each item is a row header, and the column headers are visually hidden. Set `translations` to translate them. The bars are hidden from assistive technology because the value column carries the same information. A marked value is read after the name of the item, in a column named by `markerText`. When `selectable`, the row buttons share one tab stop and the arrow keys move between them.
