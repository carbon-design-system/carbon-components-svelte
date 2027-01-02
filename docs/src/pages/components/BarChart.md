---
components: ["BarChart"]
description: Bar chart compares values across categories, grouped side by side, stacked, or normalized to shares, with a keyboard accessible tooltip and a toggleable legend.
---

<script>
  import { BarChart } from "carbon-components-svelte/viz";

  const PRODUCTS = ["Cloud", "Data", "Security"];
  const data = ["Q1", "Q2", "Q3", "Q4"].flatMap((quarter, i) =>
    PRODUCTS.map((product, p) => ({
      quarter,
      product,
      revenue: 24 + p * 9 + i * (6 - p) + ((i * 7 + p * 5) % 8),
    })),
  );
  const likert = ["Easy to use", "Fast", "Reliable"].flatMap((statement, i) => [
    { statement, answer: "Strongly disagree", share: -[0.05, 0.12, 0.03][i] },
    { statement, answer: "Disagree", share: -[0.15, 0.2, 0.1][i] },
    { statement, answer: "Agree", share: [0.5, 0.4, 0.47][i] },
    { statement, answer: "Strongly agree", share: [0.3, 0.28, 0.4][i] },
  ]);
  const teams = [
    ["Customer success", 182],
    ["Platform engineering", 141],
    ["Billing and payments", 97],
    ["Identity and access", 64],
    ["Developer relations", 38],
    ["Security operations", 21],
  ].map(([team, tickets]) => ({ team, tickets }));
  const single = data.filter((row) => row.product === "Cloud");
  const change = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({
    month,
    net: [12, 18, -6, 9, -14, 21][i],
  }));
  const incidents = [
    { service: "Checkout", errors: 12 },
    { service: "Search", errors: 340 },
    { service: "Billing", errors: 0 },
    { service: "Sign-in", errors: 4800 },
    { service: "Exports", errors: 95_000 },
  ];
  const daily = Array.from({ length: 60 }, (_, i) => ({
    day: new Date(2026, 6, 1 + i).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    orders: 40 + Math.round(Math.sin(i / 5) * 18) + ((i * 37) % 11),
  }));
  const monthly = Array.from({ length: 12 }, (_, month) => ({
    date: new Date(2026, month, 1),
    signups: 300 + Math.round(Math.sin(month / 2) * 120) + month * 25,
  }));
</script>

## Basic

Import `BarChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

It is a ready-made composition of the [Chart](/components/Chart) parts. Bar length encodes the value, so the y axis includes zero.

Pass long format `data`, one row per category and series, and name the fields with `x`, `y`, and `series`. Set `title`: it names the chart for assistive technology.

<BarChart {data} x="quarter" y="revenue" series="product" title="Revenue by quarter" />

## Modes

### Stacked

Set `mode` to `"stacked"` to pile the series up. The y axis grows to fit the tallest pile.

<BarChart {data} x="quarter" y="revenue" series="product" title="Stacked revenue" mode="stacked" />

### Normalized

Set `mode` to `"normalized"` to show each series as a share of its category. The axis runs from 0% to 100%, and the tooltip writes each value with its share: `1,428 (74%)`. `yFormat` formats the value.

<BarChart {data} x="quarter" y="revenue" series="product" title="Revenue mix" mode="normalized" />

## Labels

Set `labels` to write each bar's value: `"outside"` past its end, `"inside"` on it, or `"auto"`, which labels the bars wide enough to carry one and leaves the rest. Stacked bars label their totals, and normalized ones the shares, always inside. Labels never overlap; where two would, the later one is dropped.

<BarChart {data} x="quarter" y="revenue" series="product" title="Revenue, labelled" labels="auto" />

<BarChart {data} x="quarter" y="revenue" series="product" title="Revenue, with totals" mode="stacked" labels="outside" />

## Diverging

A stacked chart piles positive values up and negative values down from the baseline, so a Likert scale or a population pyramid is a stacked chart whose unfavorable side is negative. Format the axis with the absolute value when the sign is only a side.

<BarChart data={likert} x="statement" y="share" series="answer" title="Agreement by statement" mode="stacked" orientation="horizontal" yFormat={(v) => `${Math.abs(Math.round(v * 100))}%`} colors={{ "Strongly disagree": "cat-13", Disagree: "cat-10", Agree: "cat-02", "Strongly agree": "cat-01" }} height={220} />

## Patterns

Set `patterns` to `"auto"` for a fill per series, or map series to `"solid"`, `"diagonal"`, `"dots"`, `"crosshatch"`, `"horizontal"`, or `"vertical"`. The series stay apart in print and in a high contrast mode, without the hues.

<BarChart {data} x="quarter" y="revenue" series="product" title="A pattern per product" mode="stacked" patterns="auto" />

## Orientation

Set `orientation` to `"horizontal"` to list the categories down the left side. It suits long labels and ranked lists, where upright bars would crowd the axis. `x` stays the category and `y` the value: only the direction changes. The left margin grows to fit the labels, up to 40% of the width.

<BarChart data={teams} x="team" y="tickets" title="Open tickets by team" orientation="horizontal" height={260} />

## Data

### Single series

Omit `series` to draw one bar per category. The legend is hidden for a single series.

<BarChart data={single} x="quarter" y="revenue" title="Cloud revenue" height={220} />

### Highlighted bars

With one series, set `highlight` to the bars that matter. They keep the color of the series and the rest turn gray.

<BarChart data={single} x="quarter" y="revenue" title="Cloud revenue" highlight={["Q3"]} height={220} />

### Negative values

A negative value hangs below the zero line.

<BarChart data={change} x="month" y="net" title="Net new accounts" height={220} />

### Log scale

Set `yScale` to `"log"` when the values span orders of magnitude. Each grid line is ten times the one before, so a bar shows the order of its value, not its share. Zero and less have no place on the axis: no bar is drawn, and the tooltip and the data table still write the value. Stacked and normalized charts stay linear, since the parts of a stack can't be compared on a log axis.

<BarChart data={incidents} x="service" y="errors" title="Errors by service" yScale="log" labels="outside" height={240} />

### Dates

Every distinct x gets its own slot. Dates are labelled as coarsely as their spacing allows, so monthly data reads as months.

<BarChart data={monthly} x="date" y="signups" title="Signups by month" height={220} />

## Sizing

Set `padding` for the gap between slots, as a fraction of the slot, and `maxBarWidth` to keep bars from growing too wide in a sparse chart.

<BarChart data={single} x="quarter" y="revenue" title="Narrow bars" maxBarWidth={16} height={220} />

## Colors and formats

Set `colors` to fix a color per series, and `yFormat` to `Intl.NumberFormat` options or a function.

<BarChart
  {data}
  x="quarter"
  y="revenue"
  series="product"
  title="Revenue by quarter"
  yTitle="Revenue (USD millions)"
  yFormat={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  colors={{ Cloud: "cat-02", Data: "cat-07", Security: "cat-13" }}
/>

## Zoom

Set `zoomBar` for a bar under the plot that narrows the categories shown: drag a handle, drag the window to pan, or use the arrow keys on a handle. The slots left grow to fill the plot. Bind `zoom` to read or set the range, as category indexes.

<BarChart data={daily} x="day" y="orders" title="Orders by day, sixty days" zoomBar zoom={[30, 59]} />

## Range

Set `brushable` to let people pick a range of bars. A drag across the plot takes every bar it touches, a press takes one, and the same press again clears it. Bars outside the range turn gray, or fade with several series. Bind `brush` to read or set the range, as the indexes of the first and last bar, and use it to filter [a table](/components/DataTable#from-a-chart).

Each end has a handle for the pointer and the keyboard. Name them by what a bar is.

<BarChart
  data={daily.slice(0, 28)}
  x="day"
  y="orders"
  title="Orders by day"
  brushable={{ startLabel: "First day", endLabel: "Last day" }}
  brush={[7, 13]}
  height={220}
/>

A press no longer selects a bar once the chart is brushable.

## Data table and export

Set `toolbar` to add buttons that swap the chart for a table of every value, download the plot as a PNG or the visible series as CSV, and show the chart fullscreen. Pass the toolbar's own props instead of `true` to name the file or add a copy button. Bind `view` to control the table yourself.

<BarChart {data} x="quarter" y="revenue" series="product" title="Revenue by quarter" toolbar={{ filename: "revenue-by-quarter", copy: true }} />

## Motion

Set `transition` to `true` to move the bars to their new place when the data changes. The bars never move on the way in, nor for a reader who prefers reduced motion.

<FileSource src="/framed/BarChart/BarChartTransition" />

## Without chrome

Set `grid`, `legend`, and `tooltip` to `false` to remove them.

<BarChart {data} x="quarter" y="revenue" series="product" title="Minimal" grid={false} legend={false} tooltip={false} height={180} />

## Accessibility

The chart is one tab stop and works as a slider, with one step per category. See [Chart](/components/Chart#keyboard) for every key. A horizontal chart follows the screen: <DocKbd label="↑" /> and <DocKbd label="↓" /> move between categories, <DocKbd label="←" /> and <DocKbd label="→" /> between series. Each category is read with every series value, such as "Q2: Cloud 35, Data 40, Security 46". The focused category takes a band and the other bars fade, so no bar changes its color.
