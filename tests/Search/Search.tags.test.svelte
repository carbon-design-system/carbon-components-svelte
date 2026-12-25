<script lang="ts">
  import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
  import AppliedFilters from "carbon-components-svelte/FilterPanel/AppliedFilters.svelte";
  import { defineFacets } from "carbon-components-svelte/FilterPanel/filter-model.js";
  import Search from "carbon-components-svelte/Search/Search.svelte";

  export let props = {};
  export let filters: ReadonlyArray<DataTableFilter> = [
    { key: "status", op: "eq", values: ["held"] },
    { key: "amount", op: "gte", values: [50] },
  ];

  const facets = defineFacets([
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [{ value: "held", label: "Held" }],
    },
    { key: "amount", label: "Amount", type: "number" },
  ]);
</script>

<Search labelText="Find a payment" {...props}>
  <AppliedFilters slot="tags" inline {facets} bind:filters />
</Search>
