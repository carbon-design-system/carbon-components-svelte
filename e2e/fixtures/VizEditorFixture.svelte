<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { NodeEditor } from "carbon-components-svelte/viz";

  let steps = [
    { id: "ask", name: "Request over €50,000", kind: "Start", x: 0, y: 96 },
    { id: "budget", name: "In the budget?", kind: "Decision", x: 224, y: 96 },
    { id: "lead", name: "Site lead approves", kind: "Person", x: 448, y: 0 },
    { id: "cfo", name: "Finance approves", kind: "Person", x: 448, y: 192 },
    { id: "bids", name: "Ask for three bids", kind: "Task", x: 672, y: 96 },
    { id: "order", name: "Place the order", kind: "Task", x: 896, y: 96 },
  ];
  let ways: Array<{ from: string; to: string; when?: string }> = [
    { from: "ask", to: "budget" },
    { from: "budget", to: "lead", when: "Yes" },
    { from: "budget", to: "cfo", when: "No" },
    { from: "lead", to: "bids" },
    { from: "cfo", to: "bids" },
    { from: "bids", to: "order" },
  ];
  let selected: {
    nodes: ReadonlyArray<string>;
    links: ReadonlyArray<string>;
  } = { nodes: [], links: [] };

  const repair = [
    { id: "a", name: "Take the pump apart" },
    { id: "b", name: "Clean all parts, dry them, and look for cracks or wear" },
    { id: "c", name: "אריזה ומשלוח" },
    { id: "d", name: "Test" },
  ];
  const rework = [
    { from: "a", to: "b" },
    { from: "b", to: "d", when: "No cracks" },
    { from: "d", to: "a", when: "Leaks again" },
    { from: "d", to: "c", when: "Tight for ten minutes at full pressure" },
    { from: "a", to: "d", when: "New" },
  ];

  const checks = [
    { id: "in", name: "Goods come in", x: 0, y: 56 },
    { id: "check", name: "Check", x: 240, y: 56 },
    { id: "stock", name: "Stock", x: 480, y: 0 },
    { id: "back", name: "Send back", x: 480, y: 112 },
  ];
  const paths = [
    { from: "in", to: "check" },
    { from: "check", to: "stock", port: "good" },
    { from: "check", to: "back", port: "bad" },
  ];

  const review = [
    { id: "draft", name: "Draft", x: 0, y: 96 },
    { id: "review", name: "Review", x: 224, y: 96 },
    { id: "sign", name: "Sign", x: 440, y: 0 },
    { id: "drop", name: "Drop", x: 416, y: 200 },
  ];
  const reviews = [
    { from: "draft", to: "review" },
    { from: "review", to: "draft", when: "Changes asked" },
    { from: "review", to: "review", when: "Reminder" },
    { from: "review", to: "sign", when: "Yes, for this year and the next" },
    { from: "review", to: "drop", when: "No" },
  ];

  const many = Array.from({ length: 80 }, (_, i) => ({
    id: `s${i}`,
    name: `Step ${i + 1}`,
  }));
  const chain = many.slice(1).map(({ id }, i) => ({
    from: `s${Math.floor(i / 2)}`,
    to: id,
  }));
  const ends = {
    id: "id",
    label: "name",
    source: "from",
    target: "to",
  } as const;
</script>

<main>
  <NodeEditor
    {...ends}
    bind:nodes={steps}
    bind:links={ways}
    bind:selected
    linkLabel="when"
    title="How should it run?"
    height={320}
    data-testid="editor"
  />
  <NodeEditor
    {...ends}
    nodes={steps}
    links={ways}
    linkLabel="when"
    title="Own content"
    nodeHeight={64}
    height={320}
    selected={{ nodes: ["cfo"], links: [] }}
    data-testid="editor-slot"
  >
    <span slot="node" let:node class="own">
      <span>{node.row.kind}</span>
      <strong>{node.label}</strong>
    </span>
  </NodeEditor>
  <NodeEditor
    {...ends}
    nodes={repair}
    links={rework}
    linkLabel="when"
    title="Without places"
    height={280}
    selected={{ nodes: [], links: ["d->a"] }}
    data-testid="editor-back"
  />
  <NodeEditor
    {...ends}
    nodes={checks}
    links={paths}
    ports={(row) => [
      { id: "in", kind: "in", side: "left" },
      ...(row.id === "check"
        ? ([
            { id: "good", kind: "out", side: "right", label: "Good" },
            { id: "bad", kind: "out", side: "right", label: "Bad" },
          ] as const)
        : ([{ id: "out", kind: "out", side: "right" }] as const)),
    ]}
    sourcePort="port"
    title="Two ways out"
    height={240}
    data-testid="editor-ports"
  />
  <div class="half">
    <NodeEditor
      {...ends}
      nodes={repair}
      links={rework}
      linkLabel="when"
      title="Down"
      vertical
      height={440}
      data-testid="editor-down"
    />
  </div>
  <NodeEditor
    {...ends}
    nodes={review}
    links={reviews}
    linkLabel="when"
    title="Two runs back"
    readonly
    height={360}
    data-testid="editor-close"
  />
  <NodeEditor
    {...ends}
    nodes={many}
    links={chain}
    title="Eighty steps"
    readonly
    height={320}
    data-testid="editor-many"
  />
  <NodeEditor {...ends} title="Loading" height={160} loading />
  <NodeEditor {...ends} title="Empty" height={160} />
  <p data-testid="state">
    {steps.map(({ id, x, y }) => `${id} ${x},${y}`).join(" ")} | {ways
      .map(({ from, to }) => `${from}->${to}`)
      .join(" ")} | {[...selected.nodes, ...selected.links].join(" ") || "none"}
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
