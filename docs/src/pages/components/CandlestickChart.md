---
components: ["CandlestickChart"]
description: Candlestick chart shows where a price began and ended in each period, and how far it went in between.
keywords: ["finance", "ohlc", "open high low close", "price", "trading"]
---

<script>
  import { CandlestickChart, ChartThreshold } from "carbon-components-svelte/viz";

  // What a tonne of aluminum cost on each working day.
  let price = 2410;
  const days = Array.from({ length: 134 }, (_, i) => new Date(2026, 7, 3 + i))
    .filter((date) => date.getDay() % 6 !== 0)
    .map((date, i) => {
      const open = price;
      const trend = i > 52 && i < 78 ? 9 : i > 84 ? -4 : 0;
      price = open + (((i * 37) % 41) - 20) + trend;
      return {
        day: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        open,
        high: Math.max(open, price) + ((i * 13) % 16),
        low: Math.min(open, price) - ((i * 11) % 16),
        close: price,
      };
    });
</script>

## Basic

Import `CandlestickChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when the range of a price within a period matters. It is a ready-made composition of the [Chart](/components/Chart) parts. When the last price of each period is enough, use a [LineChart](/components/LineChart). For volume, averages, and indicators, use a [StockChart](/components/StockChart).

Pass one row per period, and tell how to read the period and its four prices. The body goes from the first to the last price, and the thin line from the lowest to the highest. A rising candle is hollow and a falling one is filled, so the direction doesn't depend on color.

<CandlestickChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" title="Price of a tonne of aluminum, USD" />

Periods stand side by side in the order of the data, so a day without trade leaves no gap. A row without all four prices is left out, and of two rows for one period the last counts. The axis starts near the lowest price, not at zero.

## Period format

Set `xFormat` to shorten a period on the axis, for example an ISO date. `xLabelFormat` does the same in the tooltip and for a screen reader.

## Highlight and selection

Set `highlight` to the periods to talk about. The rest turn gray. `selected` is the name of the period that a click, Enter, or Space picked, and the `select` event has its row.

<CandlestickChart data={days.slice(-10)} x="day" open="open" high="high" low="low" close="close" highlight={["Dec 9"]} title="The largest fall was on December 9" />

## Color

Set `upColor` and `downColor` to change the colors, for example where red means a rise. Set `hollow` to `false` to fill a rising candle too. Then only the color tells a rise from a fall.

<CandlestickChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" upColor="error" downColor="success" title="Price of a tonne of aluminum, USD" />

## Thresholds

Other marks go in the default slot.

<CandlestickChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" title="Price against the budget, USD">
  <ChartThreshold y={2600} label="Budget" labelAlign="start" />
</CandlestickChart>

## Zoom

Set `zoomBar` to show a bar under the chart to zoom with. `zoom` binds to the range in view, as indexes.

<CandlestickChart data={days} x="day" open="open" high="high" low="low" close="close" zoom={[60, 93]} zoomBar title="Price of a tonne of aluminum, USD" />

## Data table and export

Set `toolbar` to show the prices as a table and to download them. `priceLabels` takes your own names for the prices.

<CandlestickChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" toolbar title="Price of a tonne of aluminum, USD" />

## Composition

`CandlestickChart` is a `Chart` with a `ChartCandles`. To draw candles in a chart of your own, pass `ChartCandles` the four prices of each period.

## Accessibility

The chart is one tab stop and works as a slider, with one step per period. The Up and Down arrow keys go through the prices of a period. See [Chart](/components/Chart#keyboard) for every key. A screen reader hears how the last price moved, and the highest and the lowest price of all. `summary` takes your own words for them.
