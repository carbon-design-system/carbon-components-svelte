<script>
  import {
    Box,
    defineFacets,
    facetCounts,
    FilterPanel,
  } from "carbon-components-svelte";

  const payments = [
    ["settled", 18450, "2026-12-11", ["urgent"], "sepa"],
    ["settled", 320.5, "2026-12-11", ["urgent", "salary"], "instant"],
    ["rejected", 74.9, "2026-12-11", [], "swift"],
    ["settled", 1250, "2026-12-12", ["salary"], "sepa"],
    ["returned", 48, "2026-12-14", ["urgent"], "target"],
    ["settled", 2600, "2026-12-15", ["salary"], "instant"],
  ].map(([status, amount, sent, marks, type]) => ({
    status,
    amount,
    sent,
    marks,
    type,
  }));

  const facets = defineFacets([
    {
      key: "status",
      label: "Status",
      type: "radio",
      options: [
        { value: "settled", label: "Settled" },
        { value: "rejected", label: "Rejected" },
        { value: "returned", label: "Returned" },
        { value: "held", label: "Held" },
      ],
    },
    {
      key: "marks",
      label: "Marks",
      type: "list",
      match: "all",
      options: [
        { value: "urgent", label: "Urgent" },
        { value: "salary", label: "Salary" },
      ],
    },
    {
      key: "amount",
      label: "Amount, €",
      type: "number",
      edges: [0, 50, 100, 500, 1000, 5000, 20000],
    },
    { key: "sent", label: "Sent", type: "date", max: "2026-12-31" },
    {
      key: "type",
      label: "Type",
      type: "tree",
      options: [
        {
          value: "euro",
          label: "Euro area",
          children: [
            { value: "sepa", label: "SEPA credit transfer" },
            { value: "instant", label: "SEPA instant" },
          ],
        },
        {
          value: "other",
          label: "Other",
          children: [
            { value: "swift", label: "SWIFT" },
            { value: "target", label: "T2" },
          ],
        },
      ],
    },
  ]);

  /** @type {import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter[]} */
  let filters = [
    { key: "amount", op: "between", values: [50, 5000] },
    { key: "type", op: "eq", values: ["sepa", "instant"] },
  ];

  $: ({ counts } = facetCounts(payments, facets, filters));
</script>

<Box display="flex" gap={7}>
  <Box width="17.5rem" minWidth="17.5rem">
    <FilterPanel {facets} bind:filters {counts} />
  </Box>
  <pre>{JSON.stringify(filters, null, 2)}</pre>
</Box>

<style>
  pre {
    margin: 0;
  }
</style>
