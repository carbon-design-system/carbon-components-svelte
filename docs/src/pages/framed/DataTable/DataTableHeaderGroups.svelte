<script>
  import { DataTable, Tag } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Cost center" },
    { key: "q1Plan", value: "Plan", group: "Q1", columnAlign: "end" },
    { key: "q1Actual", value: "Actual", group: "Q1", columnAlign: "end" },
    { key: "q2Plan", value: "Plan", group: "Q2", columnAlign: "end" },
    { key: "q2Actual", value: "Actual", group: "Q2", columnAlign: "end" },
  ];
  const rows = [
    {
      id: "a",
      name: "Order platform",
      q1Plan: 2071,
      q1Actual: 2083,
      q2Plan: 2111,
      q2Actual: 2114,
    },
    {
      id: "b",
      name: "Payments",
      q1Plan: 2797,
      q1Actual: 2809,
      q2Plan: 2837,
      q2Actual: 2840,
    },
  ];
</script>

<DataTable {headers} {rows}>
  <svelte:fragment slot="headerGroup" let:group>
    {group}
    {#if group === "Q2"}<Tag size="sm" type="blue">In progress</Tag>{/if}
  </svelte:fragment>
</DataTable>
