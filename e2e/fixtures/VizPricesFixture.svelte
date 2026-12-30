<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { CandlestickChart, StockChart } from "carbon-components-svelte/viz";

  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  // What a tonne of aluminum cost on each working day, and what was traded.
  let price = 2410;
  const metal = Array.from({ length: 134 }, (_, i) => new Date(2026, 7, 3 + i))
    .filter((date) => date.getDay() % 6 !== 0)
    .map((date, i) => {
      const open = price;
      const trend = i > 52 && i < 78 ? 9 : i > 84 ? -4 : 0;
      price = Math.round(open + (random() + random() - 1) * 40 + trend);
      return {
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        open,
        high: Math.round(Math.max(open, price) + random() * 16),
        low: Math.round(Math.min(open, price) - random() * 16),
        close: price,
        tonnes: Math.round(
          9000 + Math.abs(price - open) * 260 + random() * 5200,
        ),
      };
    });
  const read = {
    x: "date",
    open: "open",
    high: "high",
    low: "low",
    close: "close",
  } as const;
</script>

<main>
  <h1 class="bx--visually-hidden">Prices</h1>
  <div class="grid">
    <CandlestickChart
      data={metal.slice(-40)}
      {...read}
      title="Price of a tonne"
      height={250}
      toolbar
    />
    <CandlestickChart
      data={metal.slice(-10)}
      {...read}
      highlight={["Dec 9"]}
      selected="Dec 11"
      title="One day marked, one selected"
      height={250}
    />
    <StockChart
      data={metal}
      {...read}
      mode="line"
      overlays={[
        { type: "sma", period: 20, label: "20-day average" },
        { type: "sma", period: 50, label: "50-day average" },
      ]}
      title="Closing price"
      height={250}
    />
    <StockChart
      data={metal}
      {...read}
      overlays={[{ type: "bollinger", label: "Average and band" }]}
      title="Price in a band"
      height={250}
    />
  </div>
  <StockChart
    data={metal}
    {...read}
    volume="tonnes"
    overlays={[{ type: "sma", label: "20-day average" }]}
    title="Price, volume and average"
    data-testid="volume"
    height={250}
  />
  <StockChart
    data={metal}
    {...read}
    volume="tonnes"
    indicators={[
      { type: "rsi", label: "Strength, 14 days" },
      { type: "macd", label: "Momentum" },
    ]}
    title="With indicators"
    data-testid="indicators"
    height={200}
    indicatorHeight={100}
    zoomBar
  />
</main>

<style>
  main {
    display: grid;
    gap: 2rem;
    grid-template-columns: minmax(0, 1fr);
    padding: 1rem;
  }

  .grid {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  }
</style>
