---
components: ["BumpChart"]
description: Bump chart shows who overtook whom, with a line for each name through its rank in every period.
keywords: ["league table", "rank", "ranking", "standings"]
---

<script>
  import { BumpChart } from "carbon-components-svelte/viz";

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const ranks = Object.entries({
    Gdańsk: [4, 3, 3, 2, 1, 1],
    Lyon: [1, 1, 2, 3, 3, 4],
    Monterrey: [2, 2, 1, 1, 2, 2],
    Osaka: [3, 4, 4, 4, 4, 3],
    Tacoma: [5, 5, 5, 5, 5, 5],
  }).flatMap(([site, places]) =>
    places.map((rank, i) => ({ site, month: months[i], rank })),
  );
  const orders = Object.entries({
    Bearings: [820, 760, 910, 990],
    Castings: [640, 720, 700, 1020],
    Cables: [450, 810, 560, 480],
    Motors: [700, 650, 580, 610],
  }).flatMap(([part, counts]) =>
    counts.map((count, i) => ({ part, month: months[i], count })),
  );
</script>

## Basic

Import `BumpChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for up to about ten names over a few periods. A rank hides by how much one is ahead, so use a [LineChart](/components/LineChart) when the values matter more than the order.

Pass one row per series and period, with the period in `x`, the place in `rank` and the name of the line in `series`. One is the best and is at the top. Periods keep the order of the data, or the one in `periods`. A line has a gap where a period is missing.

<BumpChart data={ranks} x="month" rank="rank" series="site" title="Sites by output" />

## Rank by value

Pass `y` instead of `rank` to rank each period by its values, the largest first. The table then lists the value beside the rank.

<BumpChart data={orders} x="month" y="count" series="part" toolbar title="Parts by orders" />

## Highlight

Set `highlight` to the lines to talk about. The rest turn gray.

<BumpChart data={ranks} x="month" rank="rank" series="site" highlight={["Gdańsk"]} title="Gdańsk leads since May" />

## Size

`rowHeight` is the height of a rank. Where periods are closer than 30 pixels, only the first and the last rank of a line are written, and some names of periods are left out. While there is no data, the chart keeps room for `placeholderRows` ranks.

<BumpChart data={ranks} x="month" rank="rank" series="site" rowHeight={24} title="Sites by output" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per line in the order of the last ranks. Enter or Space selects, and Escape leaves the line. Each line is read with its first and last rank and how far it moved, such as "Gdańsk: rank 4 Jan, rank 1 Jun, up 3". `words` and `summary` change the words. Every line has its name at both ends and its rank in the dots, so no color is needed to tell them apart. The data table lists every rank.
