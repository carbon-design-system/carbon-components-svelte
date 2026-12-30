<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    ParallelCoordinates,
    RadarChart,
  } from "carbon-components-svelte/viz";

  const topics = ["On time", "Undamaged", "Price", "Speed", "Contact", "CO₂"];
  const scores = Object.entries({
    Halden: [8.6, 7.9, 4.8, 8.2, 7.1, 5.2],
    "Alpina Rail": [7.2, 8.8, 7.4, 5.1, 6, 9.1],
  }).flatMap(([carrier, values]) =>
    topics.map((topic, i) => ({ carrier, topic, score: values[i] })),
  );
  const gaps = [
    ...scores.filter(
      ({ carrier, topic }) => carrier === "Halden" || topic !== "Price",
    ),
    ...topics.map((topic) => ({ carrier: "Average", topic, score: 6.5 })),
  ];
  const long = [
    ["Delivered within the agreed hours", 8.6],
    ["Answers the phone", 4.1],
    ["Packed without a single damage", 7.9],
    ["Price for one hundred kilograms", 4.8],
  ].map(([topic, score]) => ({ topic, score }));
  const radar = {
    data: scores,
    axis: "topic",
    value: "score",
    series: "carrier",
    max: 10,
    subtitle: "Points out of ten",
  } as const;

  const carriers = (
    [
      ["Halden", "Road", 17.4, 1.9, 5.5, 0.9, 7],
      ["Brevik", "Road", 20.2, 3.4, 4.8, 0.6, 6.7],
      ["Sorano", "Road", 23.1, 2.3, 6.9, 1, 8],
      ["Kestrel", "Road", 16, 3.6, 2.3, 0.6, 7.4],
      ["Marlow", "Road", 22.2, 1.5, 4.8, 0.5, 6.3],
      ["Ostrava Lines", "Road", 16, 4.7, 3.2, 0.5, 6],
      ["Tessin", "Road", 17, 2.8, 6, 1.2, 6.7],
      ["Volare", "Road", 19.4, 4.1, 4.3, 0.7, 5.8],
      ["Nordweg", "Road", 22.7, 3, 2.4, 0.1, 6.8],
      ["Cantabria", "Road", 16.4, 3.3, 4.7, 1.5, 8],
      ["Fenwick", "Road", 18.3, 1.3, 0.8, 0.7, 6.9],
      ["Lumen", "Road", 17.5, 3.5, 5.6, 0.4, 6.2],
      ["Alpina Rail", "Rail", 16.9, 4.9, 3.7, 0.7, 1.1],
      ["Meridian", "Rail", 11.4, 4.6, 4.8, 0.1, 2.2],
      ["Bohemia Rail", "Rail", 11.7, 4.9, 6.1, 1.4, 2.5],
      ["Adria", "Rail", 12.8, 5.8, 1.7, 0.9, 2],
      ["Corvus", "Rail", 13.5, 5.5, 1.1, 1.4, 3.1],
      ["Ibex", "Rail", 13.8, 4.5, 3.3, 1.1, 1.4],
      ["Danube Rail", "Rail", 10.3, 5.6, 3.4, 0.6, 1.7],
      ["Pelago", "Sea", 5.9, 9.2, 4.9, 1.3, 1],
      ["Biscay", "Sea", 12.2, 10.9, 6.7, 1.5, 2.5],
      ["Skagen", "Sea", 1.2, 7.3, 3.2, 1.7, 0.5],
      ["Levant", "Sea", 6.1, 8.6, 8.5, 1.6, 0.9],
      ["Atlas Sea", "Sea", 2, 11.4, 7.1, 0.9, 0.9],
      ["Boreal", "Sea", 1.7, 9.2, 6.9, 1.3, 0.8],
    ] as const
  ).map(([carrier, kind, price, days, late, damaged, co2]) => ({
    carrier,
    kind,
    price,
    days,
    late,
    damaged,
    co2,
  }));
  const percent = (value: number) => `${value}%`;
  const parallel = {
    data: carriers,
    label: "carrier" as const,
    series: "kind" as const,
    dimensions: [
      {
        key: "price",
        label: "€/100 kg",
        format: (value: number) => `€${value}`,
      },
      { key: "days", label: "Days" },
      { key: "late", label: "Late", format: percent },
      { key: "damaged", label: "Damaged", format: percent },
      { key: "co2", label: "CO₂", format: (value: number) => `${value} kg` },
    ],
    subtitle: "All 25, by kind",
  };
  let brushes: Record<string, [number, number]> = {};
  let kept = carriers.length;
</script>

<main>
  <RadarChart {...radar} title="Two carriers" toolbar data-testid="radar" />
  <RadarChart
    {...radar}
    data={gaps}
    title="Against the average"
    palette="distinct"
    highlight={["Halden", "Alpina Rail"]}
    selectable
    selected="Speed"
    data-testid="radar-gaps"
  />
  <RadarChart
    data={long}
    axis="topic"
    value="score"
    title="One carrier"
    subtitle="Points"
    diameter={200}
    data-testid="radar-long"
  />
  <ParallelCoordinates
    {...parallel}
    title="Carriers compared"
    toolbar
    brushable
    bind:brushes
    selectable
    on:brush={({ detail }) => (kept = detail.data.length)}
    data-testid="parallel"
  />
  <ParallelCoordinates
    {...parallel}
    title="Ranges set"
    brushable
    brushes={{ late: [0, 5], damaged: [0, 1] }}
    data-testid="parallel-ranges"
  />
  <ParallelCoordinates
    {...parallel}
    title="Rail against the others"
    highlight={["Rail"]}
    selectable
    selected={15}
    height={240}
    data-testid="parallel-highlight"
  />
  <ParallelCoordinates
    data={[
      { name: "a", price: 4.5, days: 3, late: 2 },
      { name: "b", price: null, days: 6, late: null },
      { name: "c", price: 7, days: null, late: 3 },
    ]}
    dimensions={["price", "days", "late"]}
    label="name"
    title="Missing values"
    height={200}
    data-testid="parallel-missing"
  />
  <RadarChart {...radar} title="Loading" loading />
  <ParallelCoordinates {...parallel} data={[]} title="Empty" />
  <p data-testid="kept">{kept} carriers: {JSON.stringify(brushes)}</p>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  }

  main > :global(*) {
    min-inline-size: 0;
  }
</style>
