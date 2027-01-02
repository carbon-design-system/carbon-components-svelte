<script>
  import {
    Button,
    DataTable,
    defineFacets,
    facetCounts,
    FilterFlyout,
    FilterPanel,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";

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
    {
      key: "amount",
      label: "Amount, €",
      type: "number",
      edges: [0, 50, 100, 500, 1000, 5000, 20000],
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
  let open = false;
  let flyout = false;

  $: ({ total, counts } = facetCounts(payments, facets, filters));

  /** @param {number} count */
  function resultsText(count) {
    return count === 1 ? "1 payment" : `${count} payments`;
  }
</script>

<div class="page">
  <FilterFlyout bind:open bind:flyout>
    <FilterPanel
      {facets}
      bind:filters
      {counts}
      resultCount={total}
      {resultsText}
    />
  </FilterFlyout>
  <div class="list">
    <DataTable
      size="short"
      title="Payments"
      description={resultsText(total)}
      {headers}
      rows={payments}
      {filters}
    >
      {#if flyout}
        <Toolbar>
          <ToolbarContent>
            <Button
              kind="ghost"
              icon={Filter}
              aria-expanded={open}
              on:click={() => (open = true)}
              >{filters.length
                ? `Filters (${filters.length})`
                : "Filters"}</Button
            >
          </ToolbarContent>
        </Toolbar>
      {/if}
    </DataTable>
  </div>
</div>

<style>
  .page {
    display: flex;
  }

  .list {
    flex: 1;
    min-width: 0;
  }
</style>
