<script>
  import {
    Box,
    DataTable,
    defineFacets,
    facetCounts,
    FilterPanel,
    filterRecords,
  } from "carbon-components-svelte";

  const payments = [
    ["E2E-7Q4M-20611", "Banca Adriatica", "settled", 18450],
    ["E2E-7Q4M-20614", "Banca Adriatica", "settled", 18450],
    ["E2E-7Q4M-20702", "Crédit Lumière", "rejected", 320.5],
    ["E2E-7Q4M-20719", "Banco del Norte", "settled", 74.9],
    ["E2E-7Q4M-20733", "Polder Spaarbank", "returned", 1250],
    ["E2E-7Q4M-20741", "Banco del Norte", "rejected", 48],
    ["E2E-7Q4M-20758", "Crédit Lumière", "settled", 2600],
    ["E2E-7Q4M-20764", "Banca Adriatica", "settled", 615.2],
    ["E2E-7Q4M-20790", "Polder Spaarbank", "settled", 95.75],
    ["E2E-7Q4M-20803", "Banco del Norte", "settled", 7300],
  ].map(([id, bank, status, amount]) => ({ id, bank, status, amount }));

  const statuses = [
    { value: "settled", label: "Settled" },
    { value: "rejected", label: "Rejected" },
    { value: "returned", label: "Returned" },
    { value: "held", label: "Held" },
  ];

  const facets = defineFacets([
    {
      key: "bank",
      label: "Bank",
      type: "list",
      options: [
        { value: "Banca Adriatica" },
        { value: "Banco del Norte" },
        { value: "Crédit Lumière" },
        { value: "Polder Spaarbank" },
      ],
    },
    {
      key: "status",
      label: "Status",
      type: "list",
      options: statuses,
    },
  ]);

  const headers = [
    { key: "id", value: "Payment" },
    { key: "bank", value: "Bank" },
    {
      key: "status",
      value: "Status",
      display: (status) =>
        statuses.find(({ value }) => value === status)?.label ?? status,
    },
    {
      key: "amount",
      value: "Amount, €",
      kind: "number",
      format: { minimumFractionDigits: 2 },
    },
  ];

  let filters = [];
  let draft = filters;
  let rows = payments;
  let loading = false;
  let request = 0;

  $: ({ counts } = facetCounts(payments, facets, draft));

  // Your server's answer.
  async function load({ detail }) {
    request += 1;
    const current = request;
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (current !== request) return;
    rows = filterRecords(payments, facets, detail);
    loading = false;
  }
</script>

<Box display="flex" gap={5}>
  <Box width="17.5rem" minWidth="17.5rem">
    <FilterPanel
      mode="batch"
      {facets}
      bind:filters
      bind:draft
      {counts}
      on:change={load}
    />
  </Box>
  <Box grow minWidth={0}>
    <DataTable size="short" {headers} {rows} {loading} />
  </Box>
</Box>
