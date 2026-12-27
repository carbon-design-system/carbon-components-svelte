---
components: ["LineChart"]
description: Line chart shows how one or more series change over a continuous or ordered axis, with a keyboard accessible tooltip and a toggleable legend.
---

<script>
  import { ChartBand, ChartThreshold, LineChart } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const START = new Date(2026, 0, 1).getTime();
  const REGIONS = ["EMEA", "APAC", "AMER"];

  function make(n, regions = REGIONS) {
    const rows = [];
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < regions.length; r++) {
        rows.push({
          date: new Date(START + (i * DAY * 365) / n),
          region: regions[r],
          revenue: Math.round(30000 + r * 9000 + Math.sin(i / (n / 9) + r) * 9000 + ((i * 7919 * (r + 1)) % 4000)),
        });
      }
    }
    return rows;
  }

  const data = make(48);
  const single = make(48, ["EMEA"]);
  const gaps = make(24, ["EMEA"]).map((row, i) => (i > 8 && i < 12 ? { ...row, revenue: null } : row));
  const large = make(20000, ["EMEA"]);
  const today = new Date(START + DAY * 240);
  const projected = single.map((row) => {
    const spread = ((row.date.getTime() - today.getTime()) / DAY) * 70;
    return spread < 0 ? row : { ...row, low: row.revenue - spread, high: row.revenue + spread };
  });
  /** @type {[number | Date, number | Date] | null} */
  let range = null;
  const quarters = ["Q1", "Q2", "Q3", "Q4"].flatMap((quarter, i) => [
    { quarter, kind: "Plan", value: 40 + i * 12 },
    { quarter, kind: "Actual", value: 36 + i * 15 },
  ]);
</script>

## Basic

Import `LineChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

It is a ready-made composition of the [Chart](/components/Chart) parts. Use those directly when you need a different arrangement.

Pass long format `data`, one row per x and series, and name the fields with `x`, `y`, and `series`. Set `title`: it names the chart for assistive technology.

<LineChart {data} x="date" y="revenue" series="region" title="Revenue by region" />

## Data

### Single series

Omit `series` to draw one line. The legend is hidden for a single series.

<LineChart data={single} x="date" y="revenue" title="EMEA revenue" height={220} />

### Categorical x

String x values make a categorical axis, in first-seen order.

<LineChart data={quarters} x="quarter" y="value" series="kind" title="Plan versus actual" points="all" height={220} />

### Missing values

A `null` or non-finite y breaks the line. It is never bridged, because a bridged gap reads as data that does not exist.

<LineChart data={gaps} x="date" y="revenue" title="Revenue with missing months" height={220} />

### Accessors

`x`, `y`, and `series` take a property name or a function. Prefer names. To use a function, declare it once in your script rather than inline.

<LineChart {data} x="date" y={(row) => row.revenue / 1000} series="region" title="Revenue, in thousands" height={220} />

## Lines

### Curves

Set `curve` to `"monotone"` for a smooth line that stays within the data, or to `"step"`, `"step-before"`, or `"step-after"`.

<LineChart data={single} x="date" y="revenue" title="Monotone curve" curve="monotone" height={220} />

### End labels

Set `labels` to `"end"` to name each line where it stops, which reads faster than a legend when the lines are few, or to `"all"` for every value that fits.

<LineChart {data} x="date" y="revenue" series="region" title="Named at the end" labels="end" legend={false} height={220} />

### Points

By default, `"auto"`, a point marks every datum while each has about 24 px of room, so a sparse series shows where it was sampled, and only the hovered one in a dense series. Set `points` to `"all"`, `"hover"`, or `"none"` to decide.

<LineChart data={quarters} x="quarter" y="value" series="kind" title="Every point" points="all" height={220} />

### Dashed series

Set `dashed` to `true`, or to the series keys to dash, for projected or secondary series. Dashes also keep series apart without relying on color.

<LineChart {data} x="date" y="revenue" series="region" title="AMER dashed" dashed={["AMER"]} height={220} />

## Axes

### Include zero

A line chart shows change, so by default the y axis fits the data. Set `zero` to start at zero.

<LineChart data={single} x="date" y="revenue" title="Starting at zero" zero height={220} />

### Fixed domain

Set `yDomain` to fixed bounds to compare charts on the same scale.

<LineChart data={single} x="date" y="revenue" title="Fixed y domain" yDomain={[0, 80000]} height={220} />

### Titles and formats

Set `xTitle` and `yTitle` to label the axes, and `yFormat` to `Intl.NumberFormat` options or a function.

<LineChart
  {data}
  x="date"
  y="revenue"
  series="region"
  title="Revenue by region"
  yTitle="Revenue"
  yFormat={{ style: "currency", currency: "USD", notation: "compact" }}
/>

## Tooltip rows

`tooltip` takes `false`, or an options object: `sort` for the order of the rows, `maxRows` to fold the rest into one line, `delay` for how long a pointer rests before it shows. See [Chart](/components/Chart#rows) for the orders.

<LineChart {data} x="date" y="revenue" series="region" title="Largest first" tooltip={{ sort: "value", maxRows: 2 }} height={200} />

## Previous period

Set `compare` to overlay the previous period: each series gains a dashed ghost in its color, shifted forward by `period`, and the tooltip writes the prior value with the change. The legend lists the series only.

<LineChart {data} x="date" y="revenue" series="region" title="Against the prior eight weeks" compare={{ period: 8 * 7 * DAY }} height={240} />

## Brush

Set `brushable` and a drag across the plot, or a handle at each end, picks a range, bound as `brush`. Use it to drive something else, a table or a KPI, where `zoomBar` changes the chart itself.

<LineChart {data} x="date" y="revenue" series="region" title="Brush a range" brushable bind:brush={range} height={220} />

<p>{range ? `${new Date(range[0]).toDateString()} to ${new Date(range[1]).toDateString()}` : "Drag across the plot"}</p>

## Forecast

Set `forecastFrom` to the x where the data turns projected. The line is dashed from there, and a marker stands at the boundary with `forecastLabel`.

Add a `ChartBand` for the interval around the projection. Its `lower` and `upper` read the bounds, and it starts at the first datum that has both.

<LineChart data={projected} x="date" y="revenue" title="Revenue, projected" forecastFrom={today} forecastLabel="Today" height={240}>
  <ChartBand lower="low" upper="high" />
</LineChart>

## Thresholds

Other marks go in the default slot. A [ChartThreshold](/components/Chart#thresholds) draws a labeled rule and keeps its value inside the y domain.

<LineChart data={single} x="date" y="revenue" title="EMEA revenue against the target" height={240}>
  <ChartThreshold y={42000} label="Target" kind="success" labelAlign="start" />
</LineChart>

## Colors

Series take Carbon's 14 categorical colors, ordered so that the first five stay apart for color-blind people. One series is blue; from two on, adding a series doesn't change the colors of the others. Set `palette` to a number to use one of Carbon's prescribed groups instead, such as `1` to match Carbon Charts. Set `colors` to fix a color per series so it stays stable across charts and filters.

<LineChart
  {data}
  x="date"
  y="revenue"
  series="region"
  title="Fixed colors"
  colors={{ EMEA: "cat-07", APAC: "cat-02", AMER: "neutral" }}
  height={220}
/>

## Selection and legend

Bind `selected` and `hidden`, and listen for `select` and `legend:toggle`. Click a legend item to hide a series. Hold Alt and click to isolate it. The last visible series cannot be hidden.

<FileSource src="/framed/LineChart/LineChartSelect" />

Set `legendPosition` to `"right"` to put the legend in a column beside the plot, where a long list of series would otherwise wrap under it. Past `maxLegendItems` (eight) the rest fold behind a "more" button, so a legend never takes the plot's height in a narrow card.

<LineChart {data} x="date" y="revenue" series="region" title="Revenue by region, legend beside" legendPosition="right" height={200} />

## Data table and export

Set `toolbar` to add buttons that swap the chart for a table of every value, download the plot as a PNG or the visible series as CSV, and show the chart fullscreen. The table is the chart's text alternative: it needs no pointer and no color vision, and assistive technology reads it as an ordinary table. Bind `view` to control it yourself.

<LineChart {data} x="date" y="revenue" series="region" title="Revenue by region" toolbar />

### Table view

<LineChart data={quarters} x="quarter" y="value" series="kind" title="Plan versus actual" toolbar view="table" height={220} />

## Live data

Push rows as they arrive, through the chart's `push` method and a `maxRows` window; rows pushed in one frame draw once, and nothing draws in a hidden tab. An appended point that stays inside the current domain leaves the axes and grid untouched. Reassigning `data` works too, and starts the window over.

<FileSource src="/framed/LineChart/LineChartLive" />

## Zoom

Set `zoomBar` for a bar under the plot that narrows the x range: drag a handle, drag the window to pan, or use the arrow keys on a handle. Bind `zoom` to read or set the range.

<LineChart {data} x="date" y="revenue" series="region" title="Revenue by region" zoomBar points="none" />

## Large data

A long series is downsampled to about two points per pixel before drawing, which keeps its shape and bounds the cost by the screen rather than the data. This chart has 20,000 points. Set `downsample` to `false` to draw them all.

<LineChart data={large} x="date" y="revenue" title="Twenty thousand points" points="none" height={220} />

## Without chrome

Set `grid`, `legend`, and `tooltip` to `false` to remove them.

<LineChart {data} x="date" y="revenue" series="region" title="Minimal" grid={false} legend={false} tooltip={false} height={180} />

## Accessibility

The chart is one tab stop and works as a slider: <DocKbd label="←" /> and <DocKbd label="→" /> move between points, <DocKbd label="↑" /> and <DocKbd label="↓" /> between series, and <DocKbd label="Enter" /> or <DocKbd label="Space" /> selects. Each point is read with its full date and every series value, such as "Jul 8, 2026: EMEA 22.5K, APAC 36.7K". See [Chart](/components/Chart#keyboard) for every key.
