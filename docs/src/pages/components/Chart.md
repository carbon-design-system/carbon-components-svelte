---
components: ["Chart", "ChartAxis", "ChartGrid", "ChartLine", "ChartArea", "ChartBars", "ChartBins", "ChartPoints", "ChartBand", "ChartWaterfall", "ChartDumbbells", "ChartLollipops", "ChartBoxes", "ChartViolins", "ChartSwarm", "ChartCandles", "ChartErrorBars", "ChartTrend", "ChartQuadrants", "ChartHexbin", "ChartContours", "ChartThreshold", "ChartRuler", "ChartReadout", "ChartMarker", "ChartAnnotations", "ChartAnomalies", "ChartTooltip", "ChartTooltipRow", "ChartLegend", "ChartBrush", "ChartZoomBar", "ChartToolbar", "ChartDataTable", "ChartColors"]
description: Chart is the root that chart marks compose inside. It turns long format rows into series, scales, and a plot box, and shares them with the marks you place in it.
---

<script>
  import { Link } from "carbon-components-svelte";
  import {
    Chart,
    ChartAnnotations,
    ChartAnomalies,
    ChartArea,
    ChartAxis,
    ChartBand,
    ChartBars,
    ChartBrush,
    ChartColors,
    ChartErrorBars,
    ChartGrid,
    ChartHexbin,
    ChartLegend,
    ChartLine,
    ChartMarker,
    ChartPoints,
    ChartQuadrants,
    ChartReadout,
    ChartRuler,
    ChartThreshold,
    ChartToolbar,
    ChartTooltip,
    ChartTooltipRow,
    ChartTrend,
    ChartZoomBar,
    DonutChart,
    flagAnomalies,
    LineChart,
  } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const START = new Date(2026, 0, 1).getTime();
  const data = ["EMEA", "APAC", "AMER"].flatMap((region, r) =>
    Array.from({ length: 48 }, (_, i) => ({
      date: new Date(START + (i * DAY * 365) / 48),
      region,
      revenue: Math.round(30000 + r * 9000 + Math.sin(i / 5 + r) * 9000 + ((i * 7919 * (r + 1)) % 4000)),
    })),
  );
  const emea = data.filter((row) => row.region === "EMEA");
  const PARTS = [90, 448, 420, 412, 443, 430, 372, 290, 198, 196, 414, 443, 415, 387, 441, 424, 40];
  const hourly = PARTS.map((count, i) => ({ time: new Date(2026, 11, 14, 6 + i), count }));
  const pings = Array.from({ length: 60 }, (_, minute) => ({
    minute,
    ms: { 18: 38.4, 41: 51, 42: 49.5 }[minute] ?? Math.round((44 + Math.sin(minute / 9) * 2 + ((minute * 7) % 5) / 4) * 10) / 10,
  }));
  const odd = flagAnomalies(pings.map((row) => row.ms), { threshold: 2 });
  const hours = emea.map((row, i) => ({ ...row, date: new Date(START + i * 3_600_000 * 1.5) }));
  const quarters = ["EMEA", "APAC", "AMER"].flatMap((region, r) =>
    ["Q1", "Q2", "Q3", "Q4"].map((quarter, i) => ({ quarter, region, revenue: 40 + r * 15 + i * 6 + ((i * 7 + r * 3) % 9) })),
  );
  const latency = Array.from({ length: 30 }, (_, i) => {
    const p50 = Math.round(120 + Math.sin(i / 4) * 25 + ((i * 7919) % 17));
    return { minute: i, p50, p10: p50 - 30 - (i % 5) * 4, p90: p50 + 60 + (i % 7) * 9 };
  });
  const net = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({ month, accounts: [12, 18, -6, 9, -14, 21][i] }));

  /** @type {[number | Date, number | Date] | null} */
  let brushed = null;
  const output = [412, 386, 441, 365, 404].map((mean, i) => ({ line: `Line ${i + 1}`, mean, error: [16, 14, 20, 28, 8][i] }));
  let seed = 7;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const around = (/** @type {number} */ middle, /** @type {number} */ reach) =>
    middle + reach * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  const parts = Array.from({ length: 3000 }, () => {
    const load = Math.min(98, Math.max(4, around(52, 16)));
    return { load, seconds: Math.max(8, around(16 + load * 0.5, 7)) };
  });
</script>

## Composition

Import the chart parts from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

For the common case use a ready-made chart, such as [LineChart](/components/LineChart), [BarChart](/components/BarChart), or [ScatterChart](/components/ScatterChart). Compose the parts yourself when you need a different arrangement.

`Chart` reads the `data` and shares series, scales, and hover state with the marks inside it. Marks that draw in the plot go in the default slot. The tooltip and the legend are HTML, so they go in the `tooltip` and `legend` slots.

<Chart {data} x="date" y="revenue" series="region" title="Revenue by region">
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" title="Revenue" />
  <ChartLine curve="monotone" />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
  <ChartLegend slot="legend" />
</Chart>

## Data

`data` is long format: one row per x and series. `x`, `y`, and `series` name the fields, or take a function. Dates make a time axis, numbers a linear one, and strings a categorical one.

Reassign `data` to update it, since a `push` into the same array changes nothing. Rows that stream in go through the chart's own `push` method, reached with `bind:this`: rows pushed in one frame draw once, nothing draws in a hidden tab, and `maxRows` keeps a sliding window.

Within a series, rows are told apart by their x, or by `key` when the x is not enough. Selection and hover follow a row by it when rows are added before it or trimmed away.

## Axes and grid

### Positions and titles

`ChartAxis` takes a `position` and an optional `title`, which reserves its own margin.

<Chart {data} x="date" y="revenue" series="region" title="Axes on three sides" height={240}>
  <ChartAxis position="bottom" title="Month" />
  <ChartAxis position="left" title="Revenue" />
  <ChartAxis position="right" hideLine />
  <ChartLine />
</Chart>

### Time ticks

Time ticks land on calendar boundaries. When hourly ticks span several days, the ones at midnight show the date.

<Chart data={hours} x="date" y="revenue" title="Hourly ticks across three days" height={220} zero={false}>
  <ChartGrid x dashed />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine points="none" />
</Chart>

### Tick format

`xFormat` writes the ticks and `xLabelFormat` writes the longer form that the tooltip and a screen reader use. Both get the x value: a number, a `Date`, or the category. `yFormat` takes `Intl.NumberFormat` options or a function.

<Chart
  data={quarters}
  x="quarter"
  y="revenue"
  series="region"
  title="Revenue by quarter"
  height={220}
  xLabelFormat={(quarter) => `${quarter} 2026`}
  yFormat={(value) => `$${value}M`}
>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
  <ChartLegend slot="legend" />
</Chart>

### Log scale

Set `yScale` to `"log"` when the values span orders of magnitude. The axis runs between powers of ten around the values above zero. Zero and less have no place on it: nothing is drawn for them, and the tooltip and the data table still write them.

Set `xScale` to `"log"` for the same along an x axis of numbers, such as file sizes. What is zero or less stays out of the plot, and only the data table lists it. Times and categories ignore it.

### Secondary axis

Set `secondary` to the series that belong on a second y axis, with its own domain. A `ChartAxis` on the right reads it. Use it when two series have different units, and never for two series that share one, since the eye compares their heights.

## Marks

Every mark takes a `series` prop, so each can draw its own share of the data. `ChartMarker` stands at an x, such as the day a price changed. Set `to` to mark a [span](#spans).

<Chart {data} x="date" y="revenue" series="region" title="EMEA filled, the others as lines" height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartArea series={["EMEA"]} />
  <ChartLine series={["APAC", "AMER"]} />
  <ChartMarker x={data[20].date} label="Price change" />
  <ChartLegend slot="legend" />
</Chart>

### Bars

`ChartBars` gives every x its own slot, dates included, and takes a `mode` of `"grouped"`, `"stacked"`, or `"normalized"`. Set `zero` on the chart, since the length of a bar encodes its value. `colorOf` colors a bar from its row, for bars that read by sign or state.

<Chart data={net} x="month" y="accounts" title="Net new accounts" height={220} zero>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartBars labels="outside" colorOf={(row) => (row.accounts < 0 ? "error" : undefined)} />
  <ChartTooltip slot="tooltip" />
</Chart>

[BarChart](/components/BarChart) and [ComboChart](/components/ComboChart) set these up.

### Bins

`ChartBins` draws rows that carry an `x0` and an `x1` as bars that touch, on a numeric x axis. [Histogram](/components/Histogram) counts the values and sets this up.

### Points

`ChartPoints` draws a point per datum. Hover then follows the nearest point instead of the nearest x, and the arrow keys step through the points one by one. `size` makes bubbles, `symbol` gives each series its own shape, and `labels` names the points. [ScatterChart](/components/ScatterChart) sets this up.

### Bands

`ChartBand` fills between two values of each datum, read by `lower` and `upper`, such as the range around a median or a forecast. A datum without them is a gap. Nest bands of a lower `opacity` for a fan.

<Chart data={latency} x="minute" y="p50" title="Median latency, 10th to 90th percentile" zero={false} height={240} yFormat={(value) => `${value} ms`}>
  <ChartAxis position="bottom" title="Minute" />
  <ChartAxis position="left" />
  <ChartBand lower="p10" upper="p90" />
  <ChartLine points="none" />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
</Chart>

### Change

`ChartWaterfall` adds up the first series, with a floating bar for each step. Set `yDomain="marks"` on the chart, since the size of a step says nothing about where its bar is. `ChartDumbbells` joins the values of two series, and `ChartLollipops` draws a line and a dot in place of a bar. [WaterfallChart](/components/WaterfallChart), [DumbbellChart](/components/DumbbellChart), and [LollipopChart](/components/LollipopChart) set these up.

### Spread

`ChartBoxes`, `ChartViolins`, and `ChartSwarm` draw a shape per category from statistics or raw values that you pass them. [BoxplotChart](/components/BoxplotChart), [ViolinPlot](/components/ViolinPlot), and [BeeswarmChart](/components/BeeswarmChart) set these up from your rows.

`ChartErrorBars` draws how sure a mean is. It reads both ends of the range from a row, with `lo` and `hi`, or a distance that is the same on both sides, with `error`. In grouped or stacked bars, pass their options as `bars`, so each range stands on its bar. The tooltip, the data table, the CSV file, and a screen reader give the range beside its value. Set its name and wording with `rangeLabel` and `rangeText`. To see whether a range holds zero, use a [ForestPlot](/components/ForestPlot).

<Chart data={output} x="line" y="mean" title="Parts an hour, with 95% confidence" height={240} zero>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartBars />
  <ChartErrorBars error="error" />
</Chart>

### Prices

`ChartCandles` draws a candle per category from the four prices that you pass it. [CandlestickChart](/components/CandlestickChart) sets it up from your rows, and [StockChart](/components/StockChart) adds volume, averages, and indicators.

### Trend and quadrants

`ChartTrend` draws the straight line that fits the points best. Leave it out when the points form no line, or let `minFit` do so: it is the part of the spread, from 0 to 1, that the line has to explain. `ChartQuadrants` cuts the plot in four, and names each part where it covers the fewest points.

<Chart data={parts.slice(0, 70)} x="load" y="seconds" title="Cycle time against load" height={240} zero={false}>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartPoints />
  <ChartQuadrants x={50} y={42} names={["Slow and idle", "Slow and busy", "Fast and idle", "Fast and busy"]} />
  <ChartTrend />
</Chart>

A screen reader does not hear the line or the names. Say what they show in the `title` or the `description`.

### Many points

From a few hundred points on, they cover each other. `ChartHexbin` counts them in cells, with a key that says how many the palest and the darkest stand for. `ChartContours` draws lines around where most of them are, and can stand behind the points. Up to a few hundred, use a [ScatterChart](/components/ScatterChart).

<Chart data={parts} x="load" y="seconds" title="3,000 parts" height={280} zero={false}>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartHexbin radius={10} />
</Chart>

### Thresholds

`ChartThreshold` draws a labeled rule at a y value, and shades the space up to `to`. The `kind` sets its color: `"error"`, `"warning"`, `"success"`, or `"info"`. The y domain always reaches it. Set `axis` to `"y2"` for a value on the secondary axis.

Where the data runs through the label, move it with `labelAlign` and `labelPosition`.

<Chart data={net} x="month" y="accounts" title="Net new accounts against the target" height={240} zero>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartBars />
  <ChartThreshold y={10} to={25} label="Target" kind="success" />
  <ChartThreshold y={-10} label="Alert" labelPosition="below" labelAlign="start" />
</Chart>

### Spans

Set `to` on `ChartMarker` to shade the time from `x`, such as an outage, a maintenance window or a holiday. A rule stands at both ends, and the label beside the start, or beside the end where there is no room. A span that goes on past the chart is cut at its edge, with no rule there. Between bars, it covers the whole slots.

Set `kind` to `"error"`, `"warning"`, `"success"`, or `"info"` for its color. It is gray without one. A screen reader hears the label and both ends in the chart's description.

<Chart data={emea} x="date" y="revenue" title="EMEA" height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartMarker x={emea[12].date} to={emea[16].date} label="Outage" kind="error" />
  <ChartMarker x={emea[44].date} to={new Date(2027, 1, 1)} label="Freeze" />
  <ChartLine />
</Chart>

### Notes

`ChartAnnotations` says what happened at a point of the data. Pass `items` with an `x`, a `y` and a short `label`, and a `kind` for the color of the point. For a moment or a span without a value, use `ChartMarker`.

A label takes the nearest place that is clear of the lines, the bars and the other labels. On a crowded chart it may cross a line. A label without room is left out of the drawing. The tooltip shows it at its x, and a screen reader hears every note in the chart's description. A few short notes work best.

<Chart data={hourly} x="time" y="count" title="Parts per hour" height={260}>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartAnnotations items={[{ x: hourly[7].time, y: 290, label: "Press 4 stopped", kind: "error" }, { x: hourly[10].time, y: 414, label: "Seals changed", kind: "success" }]} />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
</Chart>

### Anomalies

`ChartAnomalies` marks the values that are odd with a diamond. `when` is the key of a boolean field, or a function of the row, its index and its series. `label` is the word for them in the tooltip and for a screen reader. When you know the limit, draw it with `ChartThreshold`.

`flagAnomalies` finds values that are far from the others. It returns `true` for each one more than `threshold` standard deviations from the mean, 3 by default. With `window`, it compares a value only with that many before it, so a new normal level is flagged once.

<Chart data={pings} x="minute" y="ms" title="Latency, ms" height={260}>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartAnomalies when={(row, i) => odd[i]} />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
</Chart>

## Highlight

Set `highlight` to the series that matter. The rest turn gray in the marks, the legend, and the labels.

<Chart {data} x="date" y="revenue" series="region" title="AMER against the other regions" highlight={["AMER"]} height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartLegend slot="legend" />
</Chart>

## Tooltip

The tooltip shows after the pointer has rested 150 ms, so a sweep across the chart flashes nothing. A key press or a tap shows it at once. A click pins it, so its text can be read and copied, until another click, <DocKbd label="Escape" />, or a press outside the chart. `ChartTooltip` takes `delay` to change the wait.

### Rows

Rows come in series order. `sort` reorders them: `"value"` puts the largest first, `"value-asc"` the smallest, `"stack"` the top of a stack, and a function any order. `maxRows` folds the rest into one line.

<Chart {data} x="date" y="revenue" series="region" title="Largest first, two rows" height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartRuler />
  <ChartTooltip slot="tooltip" sort="value" maxRows={2} />
</Chart>

### Custom content

`ChartTooltip` passes `x`, `xLabel`, and the hovered `points` to its slot. Each point carries its `series`, `datum`, `color`, and a formatted `value`.

<Chart {data} x="date" y="revenue" series="region" title="Custom tooltip" height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartRuler />
  <svelte:fragment slot="tooltip">
    <ChartTooltip let:points let:xLabel>
      <strong>Week of {xLabel}</strong>
      {#each points as point (point.series)}
        <ChartTooltipRow color={point.color} label={`${point.series} region`} value={`$${point.value}`} />
      {/each}
    </ChartTooltip>
  </svelte:fragment>
</Chart>

### Value in the header

Put `ChartReadout` in the `actions` slot to write the value under the cursor beside the title, and the latest value while there is no cursor. It covers nothing, so it suits a small chart with one series. With more than one, set `series` to the one to read.

<Chart data={emea} x="date" y="revenue" title="EMEA" height={160}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartRuler />
  <ChartLine points="hover" />
  <ChartReadout slot="actions" />
</Chart>

## Loading, empty, and error

Set `loading` while the data is on its way. A skeleton covers the plot, the axes stay in place so nothing jumps when the data lands, and the chart is marked busy.

<Chart data={[]} x="date" y="revenue" title="Loading" height={200} loading>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
</Chart>

With no data the plot shows `emptyText`. Fill the `empty` slot for anything richer, such as a link to change the filters.

<Chart data={[]} x="date" y="revenue" title="Empty" height={200} emptyText="No revenue in this period">
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
</Chart>

Set `error` when the request failed. The chart keeps its box and its title, and the `error` slot takes an action such as a retry. `asOf` writes when the data was fetched in the header, so old data says so.

<Chart data={[]} x="date" y="revenue" title="Error" height={200} error asOf={new Date(2026, 9, 24, 9, 41)}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <svelte:fragment slot="error">Could not reach the revenue service. <Link href="#">Retry</Link></svelte:fragment>
</Chart>

## Toolbar and data table

`ChartToolbar` goes in the `toolbar` slot. It switches the chart to a table of every value, downloads the plot as an image, downloads the visible series as CSV, and shows the chart fullscreen. Set `copy`, `copyImage`, `print`, or `sound` for more buttons, and `image` or `fullscreen` to `false` for fewer. A failed download or copy fires `export:error`.

The table is the chart's text alternative. Bind `view` to show it from a control of your own, and use the `table` slot to replace it.

<Chart {data} x="date" y="revenue" series="region" title="Revenue by region" height={240}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartToolbar slot="toolbar" filename="revenue-by-region" copy />
  <ChartLegend slot="legend" />
</Chart>

## Compare periods

Set `compare` to draw the previous period. Every row shifted forward by `period`, in milliseconds on a time axis, becomes a ghost of its series: dashed, in the same color, out of the legend, and written under its series in the tooltip with the change.

<Chart {data} x="date" y="revenue" series="region" title="Against the previous eight weeks" height={260} compare={{ period: 8 * 7 * DAY }}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartRuler />
  <ChartTooltip slot="tooltip" />
  <ChartLegend slot="legend" />
</Chart>

## Brush

`ChartBrush` lets a drag across the plot pick an x range. The range binds as `brush` and fires `brush` when the drag ends. A click on the plot clears it, as does <DocKbd label="Escape" />. On an axis of categories, a press takes one category instead of selecting its point, and the same press again clears it. Use it to filter something else, such as a table.

The range has a handle at each end, which stand at the ends of the axis without one. Name them with `startLabel` and `endLabel`. They move from one point of the data to the next:

| Key, on a handle | Action |
| --- | --- |
| <DocKbd label="←" /> <DocKbd label="→" /> | Move it to the previous or next point. Where points are close together on a time or number axis, it moves by a hundredth of the visible axis. |
| <DocKbd label="PageUp" /> <DocKbd label="PageDown" /> | Move it by a tenth of the visible axis |
| <DocKbd label="Home" /> <DocKbd label="End" /> | Move it as far as it goes |
| <DocKbd label="Shift" /> with any of these | Move the whole range |
| <DocKbd label="Escape" /> | Clear the range |

From a focused point, <DocKbd label="Shift" /> with an arrow key grows a range too.

<Chart {data} x="date" y="revenue" series="region" title="Drag across the plot" height={240} bind:brush={brushed}>
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine />
  <ChartBrush />
  <ChartTooltip slot="tooltip" />
</Chart>

<p>{brushed ? `${new Date(brushed[0]).toDateString()} to ${new Date(brushed[1]).toDateString()}` : "Nothing brushed"}</p>

## Zoom

`ChartZoomBar` goes in the `zoom` slot, under the plot. It draws the whole dataset small, with a window over the visible range: drag a handle to resize it, drag the window to pan, and double click to reset. Bind `zoom` to read or set the range. The y axis keeps its full range, so values stay comparable as the window moves.

Set `zoomable` to zoom from the plot itself: <DocKbd label="Ctrl" /> or <DocKbd label="Cmd" /> with the wheel, or a pinch, zooms about the pointer, and <DocKbd label="+" />, <DocKbd label="-" />, and <DocKbd label="0" /> zoom from the keyboard. Plain scrolling over a chart still scrolls the page.

<Chart {data} x="date" y="revenue" series="region" title="Revenue by region" height={220}>
  <ChartGrid />
  <ChartAxis position="bottom" />
  <ChartAxis position="left" />
  <ChartLine points="none" />
  <ChartZoomBar slot="zoom" />
  <ChartLegend slot="legend" />
  <ChartTooltip slot="tooltip" />
</Chart>

## Linked charts

Charts that share a `syncId` share hover. On a time or numeric axis, each linked ruler uses the same x. A series shows its nearest sample if it falls within half the series’ median sample interval. Across a gap, the ruler stays at the shared x, the tooltip has no row for that series, and `ChartReadout` shows `emptyText`.

`sync` also shares `"zoom"`, `"brush"`, `"selection"`, or `"hidden"` when requested.

<LineChart data={quarters} x="quarter" y="revenue" series="region" title="Point at one chart" syncId="linked" sync={["hover", "hidden"]} height={200} />
<LineChart data={quarters} x="quarter" y="revenue" series="region" title="The other follows" curve="step" syncId="linked" sync={["hover", "hidden"]} height={200} />

## Colors across charts

A chart hands out colors in the order it meets the names. Another chart on the page that leaves a name out, or sorts them differently, gives the rest other colors.

Put the charts in `ChartColors` and list every name on the page in `names`. Each keeps one color in all of them: the name of a series, a slice or a part. A name that isn't listed gets its color from its chart, which may be the color of another name.

Set `colors` for single names, for example `{ Other: "neutral" }`. A chart's own `colors` win over both.

<ChartColors names={["EMEA", "APAC", "AMER"]}>
  <LineChart data={quarters.filter((row) => row.region !== "EMEA")} x="quarter" y="revenue" series="region" title="Without EMEA" height={200} />
  <DonutChart
    data={[
      { region: "AMER", revenue: 48 },
      { region: "EMEA", revenue: 31 },
      { region: "APAC", revenue: 21 },
    ]}
    category="region"
    value="revenue"
    title="Largest first"
  />
</ChartColors>

## Keyboard

The plot is one tab stop. By default it is a slider with one step per point, which a screen reader reads as any other slider and a swipe on a phone moves.

| Key | Action |
| --- | --- |
| <DocKbd label="←" /> <DocKbd label="→" /> | Move to the previous or next point |
| <DocKbd label="↑" /> <DocKbd label="↓" /> | Move to the previous or next series |
| <DocKbd label="Home" /> <DocKbd label="End" /> | Move to the first or last point |
| <DocKbd label="Enter" /> <DocKbd label="Space" /> | Select the point |
| <DocKbd label="Escape" /> | Clear the point and the brush |

Set `keyboard="application"` to give the plot `role="application"` instead, which announces each point through a live region and has no slider.

## Writing a mark

A mark is a component that reads the chart context and draws SVG. `groups` holds the series, `scales` maps data to pixels, and `hover` holds the focused point. Subscribe only to what you draw from: a mark that does not read `hover` never draws again while the pointer moves.

```svelte
<script>
  import { getContext } from "svelte";
  import { CHART_CONTEXT } from "carbon-components-svelte/viz";

  const { groups, scales } = getContext(CHART_CONTEXT);
</script>

{#each $groups as group (group.key)}
  <text x={$scales.plot.x1} y={$scales.y.map(group.ys.at(-1))}>{group.key}</text>
{/each}
```

## Accessibility

Always set `title`: it names the chart, and in the tooltip and the data table a lone series too. Where the page already has a heading, set `aria-label` instead. A screen reader also hears what the chart shows in a few sentences: how many points, where it starts and ends, the highest and lowest value, and each labeled threshold. Bars and points over names, such as teams, have no start and end, so only the highest and lowest are said. For bars over time, pass dates instead of names to hear the change. Set `summary` to translate those sentences, or to `false` to leave them out. The tooltip and the axes are hidden from assistive technology, so nothing is read twice, and the data table gives every value as text.

A chart writes ids into its SVG under its `id`. On a server-rendered page, set one per chart.
