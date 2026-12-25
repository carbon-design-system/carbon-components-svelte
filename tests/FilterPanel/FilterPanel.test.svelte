<script lang="ts">
  import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
  import AppliedFilters from "carbon-components-svelte/FilterPanel/AppliedFilters.svelte";
  import FilterFlyout from "carbon-components-svelte/FilterPanel/FilterFlyout.svelte";
  import FilterPanel from "carbon-components-svelte/FilterPanel/FilterPanel.svelte";
  import {
    defineFacets,
    facetCounts,
  } from "carbon-components-svelte/FilterPanel/filter-model.js";

  export let mode: "instant" | "batch" = "instant";
  export let filters: ReadonlyArray<DataTableFilter> = [];
  export let onchange: (
    filters: ReadonlyArray<DataTableFilter>,
  ) => void = () => {};

  const BANKS =
    "Ardennes Baltica Cantábrica Daugava Elbe Forli Garda Hansa Isar Jura Kaupunki".split(
      " ",
    );
  // Each bank has one payment more than the next: 11, 10, and so on.
  const payments = BANKS.flatMap((bank, i) =>
    Array.from({ length: BANKS.length - i }, (_, n) => ({
      bank,
      status: n === 0 ? "rejected" : "settled",
      reason: n === 0 ? "closed" : undefined,
      amount: (i + 1) * 10,
      type: n % 2 ? "sepa" : "instant",
    })),
  );
  const facets = defineFacets([
    {
      key: "bank",
      label: "Bank",
      type: "list",
      options: BANKS.map((value) => ({ value })),
    },
    {
      key: "status",
      label: "Status",
      type: "radio",
      options: [
        { value: "settled", label: "Settled" },
        { value: "rejected", label: "Rejected" },
        { value: "held", label: "Held" },
      ],
    },
    {
      key: "reason",
      label: "Reason",
      type: "list",
      options: [{ value: "closed", label: "Closed account" }],
      showWhen: (filters) =>
        filters.some(({ values }) => values.includes("rejected")),
    },
    {
      key: "amount",
      label: "Amount",
      type: "number",
      edges: [0, 50, 100, 150],
    },
    {
      key: "due",
      label: "Due",
      type: "date",
      min: "2026-12-01",
      max: "2026-12-31",
    },
    {
      key: "type",
      label: "Type",
      type: "tree",
      options: [
        {
          value: "euro",
          label: "Euro area",
          children: [
            { value: "sepa", label: "SEPA" },
            { value: "instant", label: "Instant" },
          ],
        },
        { value: "swift", label: "SWIFT" },
      ],
    },
  ]);

  let draft = filters;
  let open = false;
  let flyout = false;
  $: ({ total, counts } = facetCounts(payments, facets, draft));
</script>

{#if flyout}
  <button type="button" on:click={() => (open = true)}>Open</button>
{/if}
<FilterFlyout bind:open bind:flyout>
  <FilterPanel
    {facets}
    bind:filters
    bind:draft
    {counts}
    {mode}
    resultCount={total}
    on:change={({ detail }) => onchange(detail)}
  />
</FilterFlyout>
<main><AppliedFilters {facets} bind:filters /></main>
