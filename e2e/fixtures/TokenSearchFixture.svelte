<script>
  import {
    defineFacets,
    facetCounts,
    FilterPanel,
    filterRecords,
    TokenSearch,
  } from "carbon-components-svelte";

  // `?q=` is the text, `?size=` the size of the field, and `?panel` puts a
  // FilterPanel with the same filters beside it.
  const params = new URLSearchParams(location.search);

  const banks = [
    "Banca Adriatica",
    "Banco del Norte",
    "Polder Spaarbank",
    "Volksbank Elbmarsch",
    "Banque Ardennes",
    "Banka Primorje",
  ];
  const states = ["settled", "held", "rejected", "returned"];

  const payments = Array.from({ length: 600 }, (_, i) => ({
    id: `E2E-NH-${100000 + i}`,
    to: banks[(i * 7 + (i % 5)) % banks.length],
    status: states[i % 11 === 0 ? 1 : i % 7 === 0 ? 2 : i % 13 === 0 ? 3 : 0],
    amount: (i * 7919) % 25000,
    due: `2026-12-${String(12 + (i % 14))}`,
  }));

  const facets = defineFacets([
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [
        { value: "settled", label: "Settled" },
        { value: "held", label: "Held" },
        { value: "rejected", label: "Rejected" },
        { value: "returned", label: "Returned" },
      ],
    },
    {
      key: "to",
      label: "To",
      type: "list",
      options: banks.map((value) => ({ value })),
    },
    { key: "amount", label: "Amount", type: "number" },
    { key: "due", label: "Due", type: "date" },
  ]);

  let value = params.get("q") ?? "";
  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [];
  let query = "";

  $: records = payments.filter(({ id, to }) =>
    `${id} ${to}`.toLowerCase().includes(query.toLowerCase()),
  );
  $: found = filterRecords(records, facets, filters);
  $: ({ counts } = facetCounts(records, facets, filters));
</script>

<div class="page">
  {#if params.has("panel")}
    <div class="panel"><FilterPanel {facets} bind:filters {counts} /></div>
  {/if}
  <main>
    <TokenSearch
      labelText="Search payments"
      hideLabel
      placeholder="Payment or bank, or a filter such as status:held"
      size={params.get("size") ?? undefined}
      {facets}
      {counts}
      resultCount={found.length}
      resultsText={(count) =>
        `${count.toLocaleString("en-US")} ${count === 1 ? "payment" : "payments"}`}
      bind:value
      bind:filters
      bind:query
    />
    <button type="button">After</button>
  </main>
</div>

<style>
  .page {
    display: flex;
    min-block-size: 100vh;
  }
  .panel {
    inline-size: 16rem;
  }
  main {
    flex: 1;
    min-inline-size: 0;
    padding: 1rem;
  }
  button {
    margin-block-start: 1rem;
  }
</style>
