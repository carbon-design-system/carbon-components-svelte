<script>
  import {
    Box,
    DataTable,
    defineFacets,
    FilterPanel,
    filterRecords,
    InlineNotification,
    NotificationActionButton,
    Stack,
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
  let rows = payments;
  /** @type {"loading" | "loaded" | "failed"} */
  let status = "loaded";
  let request = 0;

  // Your server. Its first answer fails.
  async function fetchPayments(filters) {
    const isFirst = request === 1;
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (isFirst) throw new Error("503");
    return filterRecords(payments, facets, filters);
  }

  async function load() {
    request += 1;
    const current = request;
    status = "loading";
    try {
      const answer = await fetchPayments(filters);
      if (current !== request) return;
      rows = answer;
      status = "loaded";
    } catch {
      // `rows` stays as it is.
      if (current === request) status = "failed";
    }
  }
</script>

<Box display="flex" gap={5}>
  <Box width="17.5rem" minWidth="17.5rem">
    <FilterPanel
      {facets}
      bind:filters
      resultCount={status === "loaded" ? rows.length : undefined}
      on:change={load}
    />
  </Box>
  <Box grow minWidth={0}>
    <Stack gap={5}>
      {#if status === "failed"}
        <InlineNotification
          lowContrast
          hideCloseButton
          title="The payments weren't loaded"
          subtitle="The list still shows the last ones."
        >
          <NotificationActionButton slot="actions" on:click={load}>
            Try again
          </NotificationActionButton>
        </InlineNotification>
      {/if}
      <DataTable size="short" {headers} {rows} loading={status === "loading"} />
    </Stack>
  </Box>
</Box>
