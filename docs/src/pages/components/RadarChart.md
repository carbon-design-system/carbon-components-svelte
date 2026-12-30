---
components: ["RadarChart"]
description: Radar chart draws a few series as shapes over measures that share one scale, to compare where each is strong.
keywords: ["spider", "web", "star", "profile", "scores"]
---

<script>
  import { RadarChart } from "carbon-components-svelte/viz";

  const topics = ["On time", "Undamaged", "Price", "Speed", "Contact", "CO₂"];
  const scores = Object.entries({
    Halden: [8.6, 7.9, 4.8, 8.2, 7.1, 5.2],
    "Alpina Rail": [7.2, 8.8, 7.4, 5.1, 6, 9.1],
  }).flatMap(([carrier, values]) =>
    topics.map((topic, i) => ({ carrier, topic, score: values[i] })),
  );
  const compared = [
    ...scores,
    ...topics.map((topic) => ({ carrier: "Average", topic, score: 6.5 })),
  ];
  const tested = scores.filter(
    ({ carrier, topic }) => carrier === "Halden" || topic !== "Price",
  );

  let selected = "Price";
</script>

## Basic

Import `RadarChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for two or three series on three to ten measures with the same scale, such as scores out of ten. With one or two measures there is no web. With more series, or when small differences matter, use a [BarChart](/components/BarChart) in groups. When each measure has a unit of its own, use [ParallelCoordinates](/components/ParallelCoordinates).

Each row is one value: `axis` names the measure and `series` whose value it is. The measures go clockwise from the top in the order of the data. Set `max` to where the scale ends. Otherwise it ends at a round number above the highest value.

<RadarChart data={scores} axis="topic" value="score" series="carrier" max={10} toolbar title="Two carriers" subtitle="Points out of ten" />

The pointer takes the nearest measure, and the tooltip has its value for every series. The web gets smaller where the names around it need the room.

## Against an average

Set `highlight` to the series that matter, and the others are gray.

<RadarChart data={compared} axis="topic" value="score" series="carrier" max={10} highlight={["Halden"]} title="Halden against the others" subtitle="Points out of ten" />

## One series

Leave out `series` for a single shape without a legend. Set `diameter` to the size of the web in pixels.

<RadarChart data={scores.filter(({ carrier }) => carrier === "Halden")} axis="topic" value="score" max={10} diameter={200} title="Halden" subtitle="Points out of ten" />

## Missing values

A series without a value for a measure is a line with a gap, and not filled. A missing value isn't a zero.

<RadarChart data={tested} axis="topic" value="score" series="carrier" max={10} title="Alpina Rail without a price" subtitle="Points out of ten" />

## Select

Set `selectable` to select a measure.

<RadarChart data={scores} axis="topic" value="score" series="carrier" max={10} selectable bind:selected title="Two carriers" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<RadarChart axis="topic" value="score" loading title="Two carriers" />

<RadarChart axis="topic" value="score" emptyText="No scores yet" title="Two carriers" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per measure. The arrow keys go through the measures, and each is read with the value of every series, such as "Price: Halden 4.8, Alpina Rail 7.4". Enter or Space selects. The description names the highest and the lowest measure of each series. `summary` changes the words. The data table lists every value.
