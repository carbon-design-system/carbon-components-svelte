<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import {
    BumpChart,
    DivergingBarChart,
    SlopeChart,
  } from "carbon-components-svelte/viz";

  const scrap = Object.entries({
    Gdańsk: [4.1, 2.6],
    Lyon: [3.2, 3.4],
    Monterrey: [5.3, 4.7],
    Osaka: [1.9, 1.8],
    "São Paulo": [4.6, 5.8],
    Tacoma: [2.8, 2.8],
  }).flatMap(([site, rates]) =>
    rates.map((rate, i) => ({ site, year: String(2025 + i), rate })),
  );
  const long = scrap.map((row) => ({
    ...row,
    site: `${row.site}, final assembly and packing`,
  }));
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
  const weeks = Array.from({ length: 26 }, (_, i) =>
    ["Osaka", "Lyon", "Tacoma"].map((site, j) => ({
      site,
      week: `Week ${i + 1}`,
      orders: 40 + ((i * (j + 3) * 7) % 23),
    })),
  ).flat();
  const answers = [
    "Strongly disagree",
    "Disagree",
    "Neutral",
    "Agree",
    "Strongly agree",
  ];
  const survey = Object.entries({
    "Deliveries arrive on time": [4, 11, 15, 46, 24],
    "I can reach a person when something is wrong": [14, 27, 21, 28, 10],
    "Prices are clear": [6, 14, 24, 39, 17],
    "The portal is easy to use": [19, 31, 12, 25, 13],
  }).flatMap(([question, counts]) =>
    counts.map((count, i) => ({ question, answer: answers[i], count })),
  );
  const votes = Object.entries({
    Night: [38, 12],
    Late: [21, 34],
    Early: [9, 47],
  }).flatMap(([shift, counts]) =>
    counts.map((count, i) => ({
      shift,
      vote: ["Against", "For"][i],
      count,
    })),
  );
  const percent = (value: number) => `${value.toFixed(1)}%`;
</script>

<main>
  <h1 class="bx--visually-hidden">Change between columns and ranks</h1>
  <div class="grid">
    <SlopeChart
      data-testid="slope"
      data={scrap}
      x="year"
      y="rate"
      series="site"
      format={percent}
      highlight={["São Paulo"]}
      title="Scrap rate by site"
      subtitle="Share of parts"
      toolbar
    />
    <SlopeChart
      data={scrap}
      x="year"
      y="rate"
      series="site"
      colorBy="direction"
      positive="down"
      format={percent}
      selected="Lyon"
      title="Better or worse"
    />
    <SlopeChart
      data={long}
      x="year"
      y="rate"
      series="site"
      colorBy="series"
      format={percent}
      title="Long names"
    />
    <BumpChart
      data-testid="bump"
      data={ranks}
      x="month"
      rank="rank"
      series="site"
      title="Sites by output"
      toolbar
    />
    <BumpChart
      data={ranks}
      x="month"
      rank="rank"
      series="site"
      highlight={["Gdańsk"]}
      selected="Lyon"
      title="Gdańsk leads since May"
    />
    <BumpChart
      data={weeks}
      x="week"
      y="orders"
      series="site"
      title="Half a year"
    />
    <DivergingBarChart
      data-testid="survey"
      data={survey}
      x="question"
      y="count"
      series="answer"
      order={answers}
      middle="Neutral"
      sides={["Disagree", "Agree"]}
      title="Customer survey"
      subtitle="Share of answers"
      toolbar
    />
    <Tile>
      <DivergingBarChart
        data={survey}
        x="question"
        y="count"
        series="answer"
        order={answers}
        middle="Neutral"
        highlight={["The portal is easy to use"]}
        title="One question"
      />
    </Tile>
    <DivergingBarChart
      data={votes}
      x="shift"
      y="count"
      series="vote"
      mode="amount"
      hue="purple-teal"
      title="New shift plan, votes"
    />
  </div>
</main>

<style>
  main {
    padding: 1rem;
  }

  .grid {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  }
</style>
