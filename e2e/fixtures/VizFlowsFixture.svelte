<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { AlluvialChart, ChordDiagram } from "carbon-components-svelte/viz";

  const claims = (
    [
      ["Customer", "Seal", "Replaced", 112],
      ["Customer", "Seal", "Refunded", 21],
      ["Customer", "Motor", "Repaired", 64],
      ["Customer", "Motor", "Replaced", 38],
      ["Customer", "Housing", "Replaced", 27],
      ["Customer", "No fault", "Sent back", 58],
      ["Customer", "Wiring", "Repaired", 33],
      ["Installer", "Seal", "Repaired", 41],
      ["Installer", "Wiring", "Repaired", 52],
      ["Installer", "Housing", "Refunded", 9],
      ["Installer", "No fault", "Sent back", 17],
      ["Own service", "Motor", "Repaired", 46],
      ["Own service", "Seal", "Replaced", 24],
      ["Own service", "Wiring", "Repaired", 12],
    ] as const
  ).flatMap(([from, cause, to, n]) => [
    { from, to: cause as string, n },
    { from: cause as string, to, n },
  ]);
  const flow = {
    data: claims,
    source: "from",
    target: "to",
    value: "n",
    subtitle: "Claims in 2026",
  } as const;

  const pallets = (
    [
      ["Turin", "Porto", 420],
      ["Turin", "Lyon", 910],
      ["Turin", "Ghent", 640],
      ["Turin", "Gdansk", 380],
      ["Porto", "Turin", 210],
      ["Porto", "Lyon", 330],
      ["Porto", "Ghent", 120],
      ["Lyon", "Turin", 560],
      ["Lyon", "Porto", 140],
      ["Lyon", "Ghent", 470],
      ["Ghent", "Turin", 180],
      ["Ghent", "Lyon", 260],
      ["Ghent", "Gdansk", 520],
      ["Gdansk", "Turin", 290],
      ["Gdansk", "Ghent", 610],
    ] as const
  ).map(([from, to, n]) => ({ from, to, n }));
  const circle = {
    data: pallets,
    source: "from",
    target: "to",
    value: "n",
    subtitle: "Pallets in 2026",
  } as const;
  const teams = [
    "Design",
    "Research",
    "Platform",
    "Support",
    "Sales operations",
    "Finance",
    "Legal",
    "People",
  ];
  const requests = teams.flatMap((from, i) =>
    teams.flatMap((to, j) =>
      (i * 3 + j) % 4 === 0
        ? [{ from, to, n: 4 + ((i * 7 + j * 5) % 11) }]
        : [],
    ),
  );

  const orders = (
    [
      ["Web shop", "Order", 40],
      ["Order", "Paid", 30],
      ["Order", "Canceled on request", 6],
      ["Web shop", "Canceled on request", 12],
      ["Paid", "Shipped", 28],
    ] as const
  ).map(([from, to, n]) => ({ from, to, n }));

  let selected: string | null = "Seal";
  let site: string | null = "Lyon";
  let presses = 0;
</script>

<main>
  <AlluvialChart
    {...flow}
    title="Who reports what, and what we do"
    toolbar
    data-testid="flow"
  />
  <AlluvialChart
    {...flow}
    data={[...claims, { from: "Replaced", to: "Seal", n: 6 }]}
    title="One goes back"
    selectable
    bind:selected
    on:select={() => (presses += 1)}
    data-testid="flow-selectable"
  />
  <AlluvialChart
    {...flow}
    title="Highlighted"
    highlight={["Seal"]}
    data-testid="flow-highlight"
  />
  <ChordDiagram
    {...circle}
    title="Pallets between sites"
    toolbar
    data-testid="chord"
  />
  <ChordDiagram
    {...circle}
    title="Selected"
    selectable
    bind:selected={site}
    data-testid="chord-selectable"
  />
  <ChordDiagram
    {...circle}
    data={requests}
    subtitle="Requests in a week"
    title="Eight teams"
    data-testid="chord-many"
  />
  <AlluvialChart
    {...flow}
    data={orders}
    subtitle="Orders in week 50"
    title="One skips two columns"
    data-testid="flow-skips"
  />
  <AlluvialChart {...flow} title="Loading" loading />
  <ChordDiagram {...circle} data={[]} title="Empty" />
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
</style>
