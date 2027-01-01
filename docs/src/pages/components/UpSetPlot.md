---
components: ["UpSetPlot"]
description: UpSet plot counts what is in several sets at once, with a row for each combination of sets and a bar for its size.
keywords: ["upset", "sets", "venn", "intersection", "overlap", "combinations"]
---

<script>
  import { UpSetPlot } from "carbon-components-svelte/viz";

  const reasons = [
    { id: "customs", label: "Customs" },
    { id: "carrier", label: "Carrier" },
    { id: "weather", label: "Weather" },
    { id: "packing", label: "Packed late" },
  ];
  /** @type {Array<[string[], number]>} */
  const counts = [
    [["customs"], 214],
    [["carrier"], 172],
    [["customs", "carrier"], 131],
    [["packing"], 96],
    [["weather", "carrier"], 87],
    [["weather"], 64],
    [["packing", "carrier"], 52],
    [["customs", "packing"], 31],
    [["customs", "weather", "carrier"], 23],
    [["weather", "packing"], 7],
  ];
  const deliveries = counts.flatMap(([why, count], i) =>
    Array.from({ length: count }, (_, n) => ({ id: `${i}-${n}`, why })),
  );

  /** @type {string | null} */
  let selected = "customs+carrier";
  let ids = ["customs", "carrier"];
</script>

## Basic

Import `UpSetPlot` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when things can be in several of three to eight sets and the question is what comes together, such as the reasons a delivery was late. When nothing overlaps, use [RankBars](/components/RankBars).

Each row of `data` is one thing. `membership` reads the ids of its sets, and `sets` has the sets in the order of their columns. The plot counts a thing once, for exactly the sets it is in. A delivery with two reasons counts for both together, and not for either one alone. The number under a set is all of its things, alone or with other sets.

<UpSetPlot data={deliveries} sets={reasons} membership="why" headerLabels={{ size: "Deliveries" }} toolbar title="Late, by reason" />

Things without a set are left out. Set `toolbar` for a table view, a CSV download and fullscreen.

## Fewer rows

Set `top` to how many combinations to list. The others are one row at the end. It has no bar, since the sum of many combinations can't be compared with a single one. `otherLabel` changes its text.

<UpSetPlot data={deliveries} sets={reasons} membership="why" top={5} headerLabels={{ size: "Deliveries" }} title="The five most common" />

## Order

With `sort="degree"`, single sets come first, then pairs, then combinations of three.

<UpSetPlot data={deliveries} sets={reasons} membership="why" sort="degree" headerLabels={{ size: "Deliveries" }} title="Single reasons first" />

## Percent

Set `valueType="percent"` to write the share of all things that are in a set. Each percent is rounded on its own, so they can add up to 99 or 101.

<UpSetPlot data={deliveries} sets={reasons} membership="why" valueType="percent" headerLabels={{ size: "Share" }} title="Late, by reason" />

## Select

Set `selectable` to select a combination. The whole row takes the pointer. The `select` event has the ids of the sets and the `rows` of the combination, for a table below the plot. `selected` is the ids joined with `+`, in the order of `sets`.

<UpSetPlot data={deliveries} sets={reasons} membership="why" selectable bind:selected on:select={({ detail }) => (ids = detail.ids)} title="Late, by reason" />

<div>Selected: {selected ? ids.join(" and ") : "none"}</div>

## Size and color

When a name of a set has no room, all names stand upright.

`size` changes the dots and the bars. `totals={false}` leaves out the numbers under the sets.

<UpSetPlot data={deliveries} sets={reasons} membership="why" size="sm" totals={false} color={3} title="Late, by reason" />

## Loading and empty

<UpSetPlot membership="why" loading title="Late, by reason" />

<UpSetPlot membership="why" emptyText="Nothing came late" title="Late, by reason" />

## Accessibility

The plot is a table. Its rows have names that only a screen reader reads, such as "Customs and Carrier", and each cell says whether the set is in the combination. `headerLabels` and `translations` change the words, and `locale` how the sets are joined.

With `selectable`, the rows are one tab stop. The up and down arrow keys move between them, and Enter or Space selects.
