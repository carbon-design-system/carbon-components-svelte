<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { ArcDiagram, HivePlot } from "carbon-components-svelte/viz";

  const stations = Object.entries({
    Parts: ["Cutting", "Milling", "Washing", "Painting"],
    Assembly: ["Sealing", "Motor", "Wiring", "Closing"],
    Tests: ["Leak test", "Test run", "Last look"],
    Shipping: ["Packing"],
  }).flatMap(([area, names]) => names.map((name) => ({ id: name, area })));
  const moves = (
    [
      ["Cutting", "Milling", 640],
      ["Milling", "Washing", 634],
      ["Washing", "Painting", 628],
      ["Washing", "Sealing", 180],
      ["Painting", "Sealing", 452],
      ["Sealing", "Motor", 630],
      ["Motor", "Wiring", 630],
      ["Wiring", "Closing", 628],
      ["Closing", "Leak test", 628],
      ["Leak test", "Test run", 571],
      ["Test run", "Last look", 552],
      ["Last look", "Packing", 530],
      ["Leak test", "Sealing", 57],
      ["Test run", "Motor", 12],
      ["Test run", "Wiring", 7],
      ["Last look", "Painting", 22],
      ["Milling", "Cutting", 6],
    ] as const
  ).map(([from, to, pumps]) => ({ from, to, pumps }));
  const line = {
    nodes: stations,
    links: moves,
    id: "id",
    group: "area",
    source: "from",
    target: "to",
    value: "pumps",
    directed: true,
    subtitle: "Pumps in week 50",
  } as const;

  const suppliers = {
    "Halden Castings": ["Housing", "Impeller"],
    "Tessin Seals": ["Seal ring"],
    "Marlow Motors": ["Motor", "Drive"],
    "Adria Cable": ["Cable"],
    "Brevik Steel": ["Shaft", "Bolts", "Bearing"],
    "Lumen Controls": ["Drive", "Cable"],
    "Volare Coatings": ["Paint"],
  };
  const pumps = {
    P20: ["Housing", "Impeller", "Shaft", "Seal ring", "Motor", "Bolts"],
    P40: [
      "Housing",
      "Impeller",
      "Shaft",
      "Seal ring",
      "Motor",
      "Drive",
      "Cable",
      "Bearing",
      "Bolts",
      "Paint",
    ],
    P60: ["Housing", "Impeller", "Shaft", "Seal ring", "Motor", "Drive"],
    "P40 X": ["Housing", "Shaft", "Seal ring", "Motor", "Drive", "Paint"],
    Booster: ["Drive", "Cable", "Motor", "Seal ring"],
  };
  const items = [
    ...Object.keys(suppliers).map((id) => ({ id, kind: "Suppliers" })),
    ...pumps.P40.map((id) => ({ id, kind: "Parts" })),
    ...Object.keys(pumps).map((id) => ({ id, kind: "Pumps" })),
  ];
  const ties = [
    ...Object.entries(suppliers).flatMap(([from, parts]) =>
      parts.map((to) => ({ from, to })),
    ),
    ...Object.entries(pumps).flatMap(([to, parts]) =>
      parts.map((from) => ({ from, to })),
    ),
  ];
  const parts = {
    nodes: items,
    links: ties,
    id: "id",
    group: "kind",
    source: "from",
    target: "to",
  } as const;
  const crowd = Array.from({ length: 60 }, (_, i) => ({
    id: `Service ${i + 1}`,
    kind: ["Frontend", "Backend", "Storage", "Batch"][i % 4],
  }));
  const calls = crowd.flatMap(({ id }, i) => [
    { from: id, to: `Service ${((i * 7 + (i % 5)) % 60) + 1}` },
    { from: id, to: `Service ${((i * 4 + 9) % 60) + 1}` },
  ]);

  let selected: string | null = "Sealing";
  let part: string | null = "Motor";
  let presses = 0;
</script>

<main>
  <div class="wide">
    <ArcDiagram
      {...line}
      title="Pumps that go back"
      toolbar
      data-testid="arc"
    />
  </div>
  <div class="wide">
    <ArcDiagram
      {...line}
      title="Tests hidden"
      hidden={["Tests"]}
      selectable
      bind:selected
      on:select={() => (presses += 1)}
      data-testid="arc-selectable"
    />
  </div>
  <HivePlot
    {...parts}
    title="What is tied together"
    toolbar
    data-testid="hive"
  />
  <HivePlot
    {...parts}
    title="Selected"
    selectable
    bind:selected={part}
    data-testid="hive-selectable"
  />
  <HivePlot
    {...parts}
    nodes={crowd}
    links={calls}
    title="Sixty services"
    data-testid="hive-many"
  />
  <ArcDiagram
    nodes={items.slice(0, 12)}
    links={ties}
    id="id"
    source="from"
    target="to"
    title="Without groups"
    data-testid="arc-plain"
  />
  <HivePlot
    {...parts}
    nodes={items.filter(({ kind }) => kind !== "Suppliers")}
    links={[
      ...ties,
      { from: "P20", to: "Booster" },
      { from: "P40", to: "P40" },
    ]}
    title="Two kinds"
    data-testid="hive-two"
  />
  <ArcDiagram
    {...line}
    links={[...moves, { from: "Sealing", to: "Sealing", pumps: 9 }]}
    title="Work done twice"
    data-testid="arc-loop"
  />
  <ArcDiagram {...line} title="Loading" loading />
  <HivePlot {...parts} nodes={[]} title="Empty" />
  <p data-testid="selected">{selected ?? "none"}, {presses}</p>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
  }

  main > :global(*) {
    min-inline-size: 0;
  }

  .wide {
    grid-column: 1 / -1;
  }
</style>
