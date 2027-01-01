<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    CirclePackChart,
    FlameGraph,
    IcicleChart,
    MarimekkoChart,
    TreemapChart,
  } from "carbon-components-svelte/viz";

  const euros = (digits: number): Intl.NumberFormatOptions => ({
    style: "currency",
    currency: "EUR",
    notation: digits > 0 ? "compact" : "standard",
    maximumFractionDigits: digits,
  });

  // What a factory buys in a year, in thousands of euros.
  const spend = Object.entries({
    Material: {
      Steel: 6840,
      Aluminum: 5210,
      Seals: 1180,
      Cables: 960,
      Castings: 3420,
      Paint: 540,
    },
    Parts: {
      Motors: 4130,
      Bearings: 1740,
      Sensors: 1290,
      Valves: 880,
      Screws: 310,
    },
    Freight: { Road: 2460, Sea: 1120, Air: 640 },
    Energy: { Power: 2980, Gas: 1370 },
    Services: { Repairs: 1060, Cleaning: 420, Security: 280, Testing: 390 },
  }).flatMap(([group, list]) =>
    Object.entries(list).map(([item, k]) => ({ group, item, cost: k * 1000 })),
  );
  const treemap = {
    data: spend,
    value: "cost",
    label: "item",
    group: "group",
    format: euros(1),
    locale: "en-US",
  } as const;

  // How much each site buys, in millions of euros, and the share of each kind.
  const sites = Object.entries({
    Turin: [12, 52, 22, 11, 15],
    Ghent: [8.9, 43, 28, 13, 16],
    Porto: [6.7, 58, 16, 9, 17],
    Lyon: [5.5, 39, 29, 14, 18],
    Gdańsk: [4.1, 48, 14, 9, 29],
  }).flatMap(([site, [size, ...shares]]) =>
    ["Material", "Parts", "Freight", "Energy, services"].map((kind, i) => ({
      site,
      size,
      kind,
      share: shares[i],
    })),
  );
  const mekko = {
    data: sites,
    x: "site",
    xValue: "size",
    y: "share",
    series: "kind",
    locale: "en-US",
  } as const;

  // The cost of one pump, by part of a part, in euros.
  const pump = [
    ["pump", null, "Pump P40"],
    ["drive", "pump", "Drive"],
    ["motor", "drive", "Motor"],
    ["winding", "motor", "Winding", 58],
    ["rotor", "motor", "Rotor", 46],
    ["shell", "motor", "Shell", 38],
    ["coupling", "drive", "Coupling", 23],
    ["control", "drive", "Control"],
    ["board", "control", "Board", 38],
    ["sensor", "control", "Sensor", 17],
    ["cable", "control", "Cable", 6],
    ["housing", "pump", "Housing"],
    ["casting", "housing", "Casting", 74],
    ["flange", "housing", "Flange", 31],
    ["paint", "housing", "Paint", 5],
    ["wheel", "pump", "Wheel"],
    ["impeller", "wheel", "Impeller", 48],
    ["bearings", "wheel", "Bearings", 26],
    ["seals", "wheel", "Seals", 14],
    ["assembly", "pump", "Assembly"],
    ["labor", "assembly", "Labor", 52],
    ["test", "assembly", "Test", 18],
  ].map(([id, parent, name, cost]) => ({
    id: id as string,
    parent: parent as string | null,
    name: name as string,
    cost: cost as number | undefined,
  }));
  const tree = {
    data: pump,
    id: "id",
    parent: "parent",
    value: "cost",
    label: "name",
    format: euros(0),
    locale: "en-US",
  } as const;

  const profile = [
    { id: "main", parent: null, fn: "loadReport", ms: 812 },
    { id: "render", parent: "main", fn: "render", ms: 430 },
    { id: "layout", parent: "render", fn: "layout", ms: 260 },
    { id: "measure", parent: "layout", fn: "measureText", ms: 190 },
    { id: "paint", parent: "render", fn: "paint", ms: 120 },
    { id: "fetch", parent: "main", fn: "fetch", ms: 210 },
    { id: "json", parent: "fetch", fn: "JSON.parse", ms: 150 },
    { id: "parse", parent: "main", fn: "parse", ms: 96 },
    { id: "token", parent: "parse", fn: "tokenize", ms: 70 },
    { id: "gc", parent: "main", fn: "collectGarbage", ms: 40 },
  ];
  const calls = {
    data: profile,
    id: "id",
    parent: "parent",
    value: "ms",
    label: "fn",
    format: (value: number) => `${value} ms`,
  } as const;

  let root: string | null = null;
  let selected: string | null = "Parts/Motors";
</script>

<main class="levels">
  <TreemapChart
    {...treemap}
    title="What we buy"
    subtitle="2026"
    toolbar
    selectable
    bind:root
    bind:selected
    upLabel="What we buy"
    data-testid="treemap"
    on:select={({ detail }) => {
      root = root === null ? detail.group : root;
    }}
  />
  <TreemapChart
    {...treemap}
    title="Inside a group"
    root="Material"
    upLabel="What we buy"
    data-testid="inside"
  />
  <TreemapChart
    {...treemap}
    title="A group hidden"
    hidden={["Material"]}
    data-testid="hidden"
  />
  <TreemapChart
    {...treemap}
    title="Highlighted"
    highlight={["Energy", "Material/Steel"]}
    data-testid="highlight"
  />
  <TreemapChart
    {...treemap}
    title="Without groups"
    group={undefined}
    valueType="percent"
    data-testid="plain"
  />
  <IcicleChart
    {...tree}
    title="Cost by part"
    selectable
    selected="motor"
    data-testid="icicle"
  />
  <IcicleChart
    {...tree}
    title="Inside a part"
    root="drive"
    data-testid="inside-part"
  />
  <FlameGraph {...calls} title="Where the time goes" data-testid="flame" />
  <MarimekkoChart
    {...mekko}
    title="By site"
    selectable
    selected="Ghent/Parts"
    data-testid="mekko"
  />
  <CirclePackChart
    {...treemap}
    title="Many sizes"
    toolbar
    selectable
    selected="Parts/Motors"
    data-testid="pack"
  />
  <CirclePackChart
    {...treemap}
    group={undefined}
    diameter={200}
    title="Circles without groups"
    data-testid="plain-pack"
  />
  <CirclePackChart
    {...treemap}
    diameter={200}
    title="Circles loading"
    loading
  />
  <TreemapChart {...treemap} title="Loading" data={[]} loading />
  <TreemapChart {...treemap} title="Empty" data={[]} />
</main>

<style>
  .levels {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  }

  .levels > :global(*) {
    min-inline-size: 0;
  }
</style>
