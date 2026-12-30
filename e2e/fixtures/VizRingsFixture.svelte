<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    SequenceSunburst,
    SunburstChart,
  } from "carbon-components-svelte/viz";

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
    format: {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    },
    locale: "en-US",
  } as const;

  // How visitors go through a shop.
  const ways = [
    { way: "Home/Search/Part/Cart/Order", visits: 1840 },
    { way: "Home/Search/Part/Cart", visits: 520 },
    { way: "Home/Search/Part", visits: 2600 },
    { way: "Home/Search", visits: 900 },
    { way: "Home/Part/Cart/Order", visits: 760 },
    { way: "Home/Part", visits: 1300 },
    { way: "Home/Orders/Invoice", visits: 1140 },
    { way: "Home/Orders", visits: 680 },
    { way: "Home", visits: 1200 },
    { way: "Search/Part/Cart/Order", visits: 520 },
    { way: "Search/Part", visits: 900 },
    { way: "Orders/Invoice", visits: 700 },
    { way: "Orders", visits: 400 },
  ];
  const visits = {
    data: ways,
    steps: "way",
    value: "visits",
    locale: "en-US",
  } as const;

  let root: string | number | null = null;
</script>

<main class="levels">
  <SunburstChart
    {...tree}
    title="Cost by part"
    subtitle="Pump P40"
    toolbar
    selectable
    selected="motor"
    diameter={280}
    data-testid="sunburst"
  />
  <SunburstChart
    {...tree}
    title="Into a part"
    selectable
    bind:root
    diameter={240}
    data-testid="into"
    on:select={({ detail }) => {
      if (!detail.leaf) root = detail.id;
    }}
  />
  <SunburstChart
    {...tree}
    title="A part hidden"
    hidden={["drive"]}
    diameter={200}
    data-testid="hidden"
  />
  <SequenceSunburst
    {...visits}
    title="Which way people take"
    diameter={280}
    data-testid="sequence"
  />
  <SequenceSunburst
    {...visits}
    title="With the way above"
    trail
    diameter={280}
    legendPosition="bottom"
    data-testid="trail"
  />
  <SunburstChart
    {...tree}
    title="Small"
    diameter={120}
    legend={false}
    data-testid="small"
  />
  <SunburstChart
    {...tree}
    title="Nothing below it"
    root="winding"
    diameter={200}
    data-testid="bare"
  />
  <SunburstChart {...tree} title="Own center" diameter={200} let:formattedTotal>
    <strong>{formattedTotal}</strong>
    a piece
  </SunburstChart>
  <SunburstChart {...tree} title="Loading" data={[]} loading diameter={200} />
  <SunburstChart {...tree} title="Empty" data={[]} diameter={200} />
</main>

<style>
  .levels {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
  }
</style>
