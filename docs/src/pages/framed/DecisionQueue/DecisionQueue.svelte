<script lang="ts">
  import { AgentAvatar, Button, DecisionQueue } from "carbon-components-svelte";

  const agents = {
    match: { name: "Matching", creature: 3, backgroundColor: "magenta" },
    names: { name: "Suppliers", creature: 9, backgroundColor: "teal" },
    bank: { name: "Bank files", creature: 21, backgroundColor: "purple" },
  } as const;

  const questions = [
    {
      id: "invoice",
      agent: "match",
      titleText: "Which invoice did Nordwind pay?",
      subtitleText: "€1,204.50, Dec 2",
      suggestedId: "20418",
      options: [
        { id: "20418", text: "20418", subtitleText: "€1,204.50, due Dec 4" },
        { id: "20397", text: "20397", subtitleText: "€1,240.50, due Nov 28" },
        { id: "none", text: "Neither", subtitleText: "Goes to open payments" },
      ],
    },
    {
      id: "supplier",
      agent: "names",
      titleText: "Is this one supplier?",
      subtitleText: "Kaya Tekstil, Kaya Textile",
      suggestedId: "one",
      options: [
        { id: "one", text: "One", subtitleText: "Same bank account" },
        { id: "two", text: "Two" },
      ],
    },
    {
      id: "file",
      agent: "bank",
      titleText: "Which day for the late file?",
      subtitleText: "142 payments from Dec 1",
      options: [
        { id: "today", text: "Dec 3" },
        { id: "then", text: "Dec 1", subtitleText: "Changes a closed day" },
      ],
    },
  ] as const;

  type Question = (typeof questions)[number];

  let items: Question[] = [...questions];
  let selectedIds: Record<string, string> = {};
  let openId: string | undefined;
  let decided: Question[] = [];

  function decide(id: string) {
    decided = [...decided, ...items.filter((item) => item.id === id)];
    items = items.filter((item) => item.id !== id);
  }

  function defer(id: string) {
    items = [
      ...items.filter((item) => item.id !== id),
      ...items.filter((item) => item.id === id),
    ];
  }

  function undo() {
    const last = decided[decided.length - 1];
    decided = decided.slice(0, -1);
    items = [last, ...items];
    openId = last.id;
  }
</script>

<div>
  <DecisionQueue
    {items}
    bind:selectedIds
    bind:openId
    on:decide={({ detail }) => decide(detail.id)}
    on:defer={({ detail }) => defer(detail.id)}
  >
    <AgentAvatar
      slot="avatar"
      let:item
      let:size
      {size}
      {...agents[item.agent]}
    />
  </DecisionQueue>
</div>
<Button
  kind="ghost"
  size="field"
  disabled={decided.length === 0}
  on:click={undo}>Undo</Button
>

<style>
  div {
    max-inline-size: 20rem;
  }
</style>
