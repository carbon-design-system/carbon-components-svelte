<script>
  import {
    DataTable,
    defineFacets,
    facetCounts,
    filterRecords,
    Stack,
    TokenSearch,
  } from "carbon-components-svelte";

  const payments = [
    ["E2E-7Q4M-20611", "Banca Adriatica", "settled", 18450, "2026-12-11"],
    ["E2E-7Q4M-20614", "Banca Adriatica", "settled", 18450, "2026-12-11"],
    ["E2E-7Q4M-20702", "Crédit Lumière", "rejected", 320.5, "2026-12-11"],
    ["E2E-7Q4M-20719", "Banco del Norte", "settled", 74.9, "2026-12-11"],
    ["E2E-7Q4M-20733", "Polder Spaarbank", "returned", 1250, "2026-12-11"],
    ["E2E-7Q4M-20741", "Banco del Norte", "rejected", 48, "2026-12-12"],
    ["E2E-7Q4M-20758", "Crédit Lumière", "settled", 2600, "2026-12-12"],
    ["E2E-7Q4M-20764", "Banca Adriatica", "settled", 615.2, "2026-12-12"],
  ].map(([id, bank, status, amount, sent]) => ({
    id: String(id),
    bank,
    status,
    amount,
    sent,
  }));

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
      options: [
        { value: "settled", label: "Settled" },
        { value: "rejected", label: "Rejected" },
        { value: "returned", label: "Returned" },
        { value: "held", label: "Held" },
      ],
    },
    { key: "amount", label: "Amount", type: "number" },
    { key: "sent", label: "Sent", type: "date" },
  ]);

  let value = "bank:banca-adriatica amount:1000..";
  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [];
  let query = "";

  $: named = payments.filter(({ id }) =>
    id.toLowerCase().includes(query.toLowerCase()),
  );
  $: found = filterRecords(named, facets, filters);
  $: ({ counts } = facetCounts(named, facets, filters));
</script>

<Stack gap={5}>
  <TokenSearch
    labelText="Search payments"
    hideLabel
    placeholder="Payment, or a filter such as status:held"
    {facets}
    {counts}
    resultCount={found.length}
    bind:value
    bind:filters
    bind:query
  />
  <DataTable
    size="short"
    headers={[
      { key: "id", value: "Payment" },
      { key: "bank", value: "Bank" },
      { key: "status", value: "Status" },
      { key: "amount", value: "Amount, €", columnAlign: "end" },
    ]}
    rows={found}
  />
</Stack>
