---
components: ["StockChart"]
description: Stock chart shows a price over time with its volume, averages over it, and indicators in panes under it.
keywords: ["bollinger bands", "finance", "macd", "moving average", "rsi", "trading", "volume"]
---

<script>
  import { ChartThreshold, StockChart } from "carbon-components-svelte/viz";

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
        tonnes: 9000 + Math.abs(price - open) * 260 + ((i * 53) % 52) * 100,
      };
    });
</script>

## Basic

Import `StockChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for people who read prices every day. Without volume and averages, use a [CandlestickChart](/components/CandlestickChart). To show only how a price moved, use a [LineChart](/components/LineChart).

Pass one row per period, and tell how to read the period and its four prices. Set `volume` to draw how much was traded as gray bars under the prices. The bars have a scale of their own, which the tooltip gives in numbers.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" volume="tonnes" title="Price of a tonne of aluminum, USD" />

## Averages

`overlays` are computed from the last price of each period: a simple average (`"sma"`), an exponential one (`"ema"`), or an average with a band (`"bollinger"`). Set `period` to how many periods they take in. A line starts where there are enough of them. Set `label` to a name that readers know.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" volume="tonnes" overlays={[{ type: "sma", label: "20-day average" }, { type: "sma", period: 50, label: "50-day average" }]} title="Price and its averages, USD" />

The band is two standard deviations above and below its average. The legend hides both together.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" overlays={[{ type: "bollinger", label: "20-day average and band" }]} title="Price in its band, USD" />

## Line

Set `mode` to `"line"` to draw a line through the last prices. The tooltip and the table keep all four.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" mode="line" overlays={[{ type: "sma", label: "20-day average" }]} title="Closing price, USD" />

## Indicators

Each of the `indicators` has a pane of its own under the prices. `"rsi"` weighs gains against losses from 0 to 100, with lines at 30 and 70. `"macd"` shows how far a fast average is from a slow one. The panes share the periods, the ruler, and the zoom. Set `zoomBar` to show a bar under the last pane to zoom with.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" volume="tonnes" indicators={[{ type: "rsi", label: "Strength, 14 days" }, { type: "macd", label: "Momentum" }]} zoomBar title="Price with indicators, USD" />

Set `height` for the pane of the prices and `indicatorHeight` for the others.

Set `color` on an indicator to change its line, and `signalColor` to change the signal line of `"macd"`. This chart keeps to one hue.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" upColor="seq-blue-05" downColor="neutral" indicators={[{ type: "macd", label: "Momentum", color: "seq-blue-07", signalColor: "neutral" }]} title="Price in one hue, USD" />

## Zoom

`zoom` binds to the range in view, as indexes.

<StockChart data={days} x="day" open="open" high="high" low="low" close="close" volume="tonnes" zoom={[60, 93]} title="Price since late October, USD" />

## Thresholds

Other marks go in the default slot, over the prices.

<StockChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" title="Price against the budget, USD">
  <ChartThreshold y={2600} label="Budget" labelAlign="start" />
</StockChart>

## Data table and export

Set `toolbar` to show the prices, the volume, and the averages as a table and to download them. `priceLabels` takes your own names for them.

<StockChart data={days.slice(-40)} x="day" open="open" high="high" low="low" close="close" volume="tonnes" toolbar title="Price of a tonne of aluminum, USD" />

## Accessibility

Each pane is one tab stop and works as a slider, with one step per period. The Up and Down arrow keys go through the values of a period. See [Chart](/components/Chart#keyboard) for every key. A screen reader hears how the last price moved, and the highest and the lowest price of all. `summary` takes your own words for them. The panes are a group with the name in `title`.
