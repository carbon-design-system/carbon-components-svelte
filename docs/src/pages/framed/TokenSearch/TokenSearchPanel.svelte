<script>
  import {
    Box,
    defineFacets,
    FilterPanel,
    TokenSearch,
  } from "carbon-components-svelte";

  const facets = defineFacets([
    {
      key: "bank",
      label: "Bank",
      type: "list",
      options: [
        { value: "Banca Adriatica" },
        { value: "Banco del Norte" },
        { value: "Crédit Lumière" },
      ],
    },
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [
        { value: "settled", label: "Settled" },
        { value: "rejected", label: "Rejected" },
      ],
    },
    {
      key: "amount",
      label: "Amount",
      type: "number",
      edges: [0, 50, 100, 500, 1000, 5000, 20000],
    },
  ]);

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [{ key: "status", op: "eq", values: ["rejected"] }];
</script>

<Box display="flex" gap={5}>
  <Box width="17.5rem" minWidth="17.5rem">
    <FilterPanel {facets} bind:filters />
  </Box>
  <Box grow minWidth={0}>
    <TokenSearch labelText="Search payments" hideLabel {facets} bind:filters />
  </Box>
</Box>
