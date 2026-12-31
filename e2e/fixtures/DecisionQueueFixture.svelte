<script lang="ts">
  import { AgentAvatar, DecisionQueue } from "carbon-components-svelte";

  const agents = {
    match: { creature: 3, backgroundColor: "magenta", name: "Matching" },
    names: { creature: 9, backgroundColor: "teal", name: "Suppliers" },
    bank: { creature: 21, backgroundColor: "purple", name: "Bank files" },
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
        {
          id: "none",
          text: "Neither",
          subtitleText: "Goes to open payments",
        },
      ],
    },
    {
      id: "same",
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
    {
      id: "fee",
      agent: "match",
      titleText: "Who pays the €12.00 bank fee?",
      subtitleText: "Halvorsen Marine",
      suggestedId: "us",
      options: [
        { id: "us", text: "We do" },
        { id: "they", text: "They do" },
      ],
    },
    {
      id: "twice",
      agent: "bank",
      titleText: "Send back the second payment?",
      suggestedId: "back",
      options: [
        { id: "back", text: "Send back" },
        { id: "keep", text: "Keep as credit" },
      ],
    },
    {
      id: "iban",
      agent: "names",
      titleText: "Which IBAN is right?",
      subtitleText: "Bakker Logistics",
      suggestedId: "new",
      options: [
        { id: "new", text: "NL20 INGB 0001 2345 67" },
        { id: "old", text: "NL91 ABNA 0417 1643 00" },
      ],
    },
  ] as const;
  const long = [
    {
      id: "terms",
      agent: "names",
      titleText:
        "Bakker Logistics now asks for payment within 14 days. Which terms go into the contract?",
      subtitleText: "Contract 2025-118, from January 1",
      suggestedId: "30",
      options: [
        {
          id: "30",
          text: "Keep 30 days and pay invoices from two of their warehouses together",
          subtitleText: "As with the other carriers",
        },
        { id: "14", text: "14 days with 2% off" },
        {
          id: "0",
          text: "Pay in advance",
          subtitleText: "Not allowed above €5,000",
          disabled: true,
        },
      ],
    },
    {
      id: "fee",
      agent: "match",
      titleText:
        "Who pays the €12.00 bank fee for the transfer to Halvorsen Marine?",
      options: [{ id: "us", text: "We do" }],
    },
  ] as const;
  const stripes = (texts: string[]) => [
    {
      id: "stripes",
      agent: "names" as const,
      titleText: "How many stripes?",
      subtitleText: "Bee",
      suggestedId: "3",
      options: texts.map((text, i) => ({
        id: String(i + 2),
        text,
        disabled: text === "Four",
      })),
    },
  ];
  const drawn = [
    { id: "two", items: stripes(["2", "3"]) },
    { id: "three", items: stripes(["Two wide ones", "Three", "Four"]) },
    { id: "four", items: stripes(["2", "3", "4", "5"]) },
  ];

  const isSmall = !location.search.includes("size=md");
  const size = isSmall ? "sm" : "md";

  type Question = (typeof questions)[number] | (typeof long)[number];
  let items: Question[] = [...questions];
  let selectedIds: Record<string, string> = {};
  const without = (id: string) => items.filter((item) => item.id !== id);

  function defer(id: string) {
    const item = items.find((one) => one.id === id);
    if (item) items = [...without(id), item];
  }
</script>

<main class:small={isSmall}>
  <div data-testid="live">
    <DecisionQueue
      {size}
      {items}
      bind:selectedIds
      on:decide={({ detail }) => (items = without(detail.id))}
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
  <div data-testid="open">
    <DecisionQueue
      labelText="Nothing suggested"
      {size}
      items={questions.slice(1, 4)}
      openId="file"
    />
  </div>
  <div data-testid="words">
    <DecisionQueue labelText="No avatars" {size} items={long} />
  </div>
  <div data-testid="long">
    <DecisionQueue labelText="Long" {size} items={long}>
      <AgentAvatar
        slot="avatar"
        let:item
        let:size
        {size}
        {...agents[item.agent]}
      />
    </DecisionQueue>
  </div>
  {#each drawn as { id, items } (id)}
    <div data-testid={id}>
      <DecisionQueue
        labelText="Drawn, {id}"
        {size}
        {items}
        selectedIds={id === "three" ? { stripes: "2" } : {}}
        let:option
      >
        <AgentAvatar
          slot="avatar"
          let:item
          let:size
          {size}
          {...agents[item.agent]}
        />
        <svg
          viewBox="0 0 60 28"
          width={isSmall ? 60 : 90}
          height={isSmall ? 28 : 42}
          aria-hidden="true"
        >
          <rect width="60" height="28" rx="14" fill="#f1c21b" />
          {#each [14, 22, 30, 38, 46].slice(0, Number(option.id)) as x (x)}
            <rect {x} width="4" height="28" fill="#161616" />
          {/each}
        </svg>
      </DecisionQueue>
    </div>
  {/each}
  <div data-testid="empty">
    <DecisionQueue labelText="Empty" {size} />
  </div>
</main>

<style>
  main {
    display: grid;
    align-items: start;
    padding: 1rem;
    gap: 1.5rem;
    grid-template-columns: repeat(auto-fill, minmax(0, 20rem));
  }

  .small {
    grid-template-columns: repeat(auto-fill, minmax(0, 16rem));
  }
</style>
