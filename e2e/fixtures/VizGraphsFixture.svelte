<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { GraphCanvas } from "carbon-components-svelte/viz";

  const systems = Object.entries({
    Customers: ["Web shop", "Dealer portal"],
    Sales: ["Orders", "Prices"],
    Finance: ["Credit check", "Invoices", "Ledger"],
    Operations: ["Production plan", "Stock", "Line control", "Shipping"],
  }).flatMap(([team, names]) => names.map((name) => ({ name, team })));
  const calls = [
    ["Web shop", "Orders"],
    ["Dealer portal", "Orders"],
    ["Dealer portal", "Prices"],
    ["Web shop", "Prices"],
    ["Orders", "Credit check"],
    ["Orders", "Production plan"],
    ["Orders", "Stock"],
    ["Production plan", "Line control"],
    ["Production plan", "Stock"],
    ["Line control", "Shipping"],
    ["Stock", "Shipping"],
    ["Shipping", "Invoices"],
    ["Credit check", "Ledger"],
    ["Invoices", "Ledger"],
  ].map(([from, to]) => ({ from, to }));
  const order = {
    nodes: systems,
    links: calls,
    id: "name",
    source: "from",
    target: "to",
  } as const;

  const steps = [
    { id: "a", name: "Take the pump apart" },
    { id: "b", name: "Clean all parts, dry them, and look for cracks or wear" },
    { id: "c", name: "אריזה ומשלוח" },
    { id: "d", name: "Test" },
  ];
  const rework = [
    { from: "a", to: "b" },
    { from: "b", to: "d" },
    { from: "d", to: "a" },
    { from: "d", to: "d" },
    { from: "d", to: "c" },
  ];

  const services = Array.from({ length: 200 }, (_, i) => ({
    name: `Service ${i + 1}`,
  }));
  const uses = services.slice(1).map(({ name }, i) => ({
    from: `Service ${Math.floor(i / 3) + 1}`,
    to: name,
  }));

  let collapsed: ReadonlyArray<string | number> = ["Production plan"];
  let selected: string | null = "Production plan";
  let presses = 0;
</script>

<main>
  <GraphCanvas
    {...order}
    group="team"
    title="What depends on what"
    height={320}
    toolbar
    data-testid="graph"
  />
  <GraphCanvas
    {...order}
    group="team"
    title="Folded"
    vertical
    height={280}
    nodeWidth={128}
    legend={false}
    selectable
    bind:collapsed
    bind:selected
    on:select={() => (presses += 1)}
    data-testid="graph-folded"
  />
  <GraphCanvas
    {...order}
    title="By team"
    lane="team"
    height={560}
    data-testid="graph-lanes"
  />
  <div class="half">
    <GraphCanvas
      nodes={steps}
      links={rework}
      id="id"
      label="name"
      source="from"
      target="to"
      title="Work that goes back"
      height={240}
      data-testid="graph-back"
    />
  </div>
  <GraphCanvas
    {...order}
    title="By team, down"
    lane="team"
    vertical
    height={480}
    data-testid="graph-lanes-down"
  />
  <GraphCanvas
    nodes={services}
    links={uses}
    id="name"
    source="from"
    target="to"
    title="Two hundred services"
    height={360}
    data-testid="graph-many"
  />
  <GraphCanvas
    {...order}
    title="Own content"
    nodeHeight={64}
    height={360}
    data-testid="graph-slot"
  >
    <span slot="node" let:node class="own">
      <strong>{node.label}</strong>
      <span>{node.row.team}</span>
    </span>
  </GraphCanvas>
  <GraphCanvas {...order} title="Loading" height={160} loading />
  <GraphCanvas {...order} nodes={[]} title="Empty" height={160} />
  <p data-testid="state">
    {selected ?? "none"}, {presses}, {collapsed.join(" ") || "open"}
  </p>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem;
  }

  main > :global(*) {
    min-inline-size: 0;
  }

  .half {
    max-inline-size: 30rem;
  }

  .own {
    display: grid;
  }
</style>
