<script>
  import { Box, defineFacets, FilterPanel } from "carbon-components-svelte";

  const facets = defineFacets([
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
    {
      key: "reason",
      label: "Reason",
      type: "list",
      options: [
        { value: "AC01", label: "Incorrect account number" },
        { value: "AC04", label: "Closed account" },
        { value: "MS03", label: "Reason not specified" },
      ],
      showWhen: (filters) =>
        filters.some(
          ({ key, values }) => key === "status" && values.includes("rejected"),
        ),
    },
  ]);

  /** @type {import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter[]} */
  let filters = [{ key: "status", op: "eq", values: ["rejected"] }];
</script>

<Box width="17.5rem">
  <FilterPanel {facets} bind:filters />
</Box>
