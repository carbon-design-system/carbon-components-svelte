<script>
  import {
    AppliedFilters,
    defineFacets,
    Search,
  } from "carbon-components-svelte";

  const facets = defineFacets([
    {
      key: "bank",
      label: "Bank",
      type: "list",
      options: [{ value: "Banca Adriatica" }, { value: "Banco del Norte" }],
    },
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [{ value: "rejected", label: "Rejected" }],
    },
    { key: "amount", label: "Amount", type: "number" },
  ]);

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [
    { key: "bank", op: "eq", values: ["Banca Adriatica"] },
    { key: "status", op: "eq", values: ["rejected"] },
    { key: "amount", op: "gte", values: [1000] },
  ];
</script>

<Search labelText="Find a payment" hideLabel placeholder="Reference, sender">
  <AppliedFilters slot="tags" inline {facets} bind:filters />
</Search>
