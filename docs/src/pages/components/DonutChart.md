---
components: ["DonutChart"]
description: Donut chart shows the parts of a whole as a ring, beside a legend that lists every slice with its share.
---

<script>
  import { BigNumber, Stack } from "carbon-components-svelte";
  import { DonutChart } from "carbon-components-svelte/viz";

  const sessions = [
    { device: "Desktop", browser: "Chrome", sessions: 38200 },
    { device: "Desktop", browser: "Safari", sessions: 9100 },
    { device: "Desktop", browser: "Firefox", sessions: 4700 },
    { device: "Mobile", browser: "Safari", sessions: 19800 },
    { device: "Mobile", browser: "Chrome", sessions: 11200 },
    { device: "Tablet", browser: "Safari", sessions: 8400 },
    { device: "Tablet", browser: "Chrome", sessions: 2600 },
    { device: "TV", browser: "Other", sessions: 4000 },
    { device: "Watch", browser: "Other", sessions: 1300 },
    { device: "Console", browser: "Other", sessions: 700 },
  ];
  const results = [
    { status: "Passed", count: 182 },
    { status: "Failed", count: 9 },
    { status: "Skipped", count: 14 },
  ];

  let selected = null;
</script>

## Basic

Import `DonutChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Angles are harder to compare than lengths. Use a donut for a few parts where the mix matters more than the exact values, and a [bar chart](/components/BarChart) to compare the parts. In a table cell, use [MicroDonut](/components/MicroDonut).

Pass `data` with a `value` and a `category`, each a key or a function. Rows that share a category are summed. Slices run clockwise from the top, largest first, and the slice under the pointer keeps its color while the rest fade.

<DonutChart data={sessions} value="sessions" category="device" title="Sessions by device" />

## Center

The hole holds the total. Set `center` to `"none"` to leave it empty, or fill the default slot. The slot gets the `total`, the `formattedTotal`, and the `active` slice, which is `null` until the pointer or the focus is on one.

<DonutChart data={sessions} value="sessions" category="device" title="Sessions by device" let:total let:active>
  <BigNumber
    value={active ? active.value : total}
    labelText={active ? active.label : "Sessions"}
  />
</DonutChart>

## Legend

Set `valueType` to `"value"` or `"both"` to write values, and `format` to say how. Set `legendPosition` to `"bottom"` in a narrow column.

<DonutChart
  data={sessions}
  value="sessions"
  category="device"
  title="Sessions by device"
  valueType="both"
  legendPosition="bottom"
  diameter={160}
/>

## Fold

At most six slices are drawn. The smallest categories past `maxSlices` fold into one neutral slice, named by `otherLabel`. Set `sort` to `"none"` to keep the order of the rows. The last categories fold then.

<DonutChart data={sessions} value="sessions" category="device" title="Sessions by device" maxSlices={4} />

## Pie

Set `innerRadius` to `0`. It is the hole's share of the radius.

<DonutChart data={sessions} value="sessions" category="browser" title="Sessions by browser" innerRadius={0} diameter={160} />

## Color

Slices take Carbon's 14 categorical colors, ordered so that the first ones stay apart for color-blind people. Set `palette` to a number to use one of Carbon's prescribed groups instead, such as `1` to match Carbon Charts, or `colors` to give a category its own: a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color. Set `highlight` to the categories that matter to turn the rest gray.

<Stack gap={6}>
  <DonutChart
    data={results}
    value="count"
    category="status"
    title="Test results"
    valueType="value"
    colors={{ Passed: "success", Failed: "error", Skipped: "neutral" }}
    diameter={160}
  />
  <DonutChart data={sessions} value="sessions" category="device" title="Sessions by device" highlight={["Mobile"]} diameter={160} />
</Stack>

## Selectable

Set `selectable` to turn the legend entries into toggle buttons. A click on a slice selects it too. Bind `selected` or listen for `select`, whose detail has the slice and the `rows` summed into it. Activating the selected slice clears the selection.

<DonutChart data={sessions} value="sessions" category="device" title="Sessions by device" selectable bind:selected />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the chart says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={6}>
  <DonutChart value="sessions" category="device" loading title="Sessions by device" diameter={160} />
  <DonutChart value="sessions" category="device" error title="Sessions by device" diameter={160} />
  <DonutChart data={[]} value="sessions" category="device" title="Sessions by device" diameter={160} />
</Stack>

## Accessibility

The `title` is the figure's caption. The ring is hidden from screen readers, since the legend says the same as text, and it stays for them with `legend={false}`. When `selectable`, the legend is one tab stop: Up and Down move between the slices, and Enter or Space selects one. A gap separates the slices, so they don't rest on color alone.
