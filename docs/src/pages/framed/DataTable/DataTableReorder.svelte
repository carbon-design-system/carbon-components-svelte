<script>
  import { DataTable } from "carbon-components-svelte";

  const headers = [
    { key: "step", value: "Step" },
    { key: "owner", value: "Owner" },
    { key: "minutes", value: "Minutes", columnAlign: "end" },
  ];

  let selectedRowIds = [];
  let rows = [
    { step: "Open a bridge with the on-call leads", owner: "Ana", minutes: 5 },
    { step: "Put up the status page notice", owner: "Kofi", minutes: 3 },
    { step: "Stop the scheduled jobs", owner: "Mei", minutes: 4 },
    { step: "Check the replication lag", owner: "Priya", minutes: 2 },
    { step: "Drain the traffic", owner: "Yusuf", minutes: 10 },
    { step: "Promote the replica", owner: "Priya", minutes: 6 },
  ].map((row) => ({ ...row, id: row.step }));
</script>

<DataTable
  reorderable
  sortable
  batchSelection
  bind:selectedRowIds
  title="Database failover"
  description="Drag a step, or press its handle"
  {headers}
  {rows}
  on:row:move={({ detail }) => {
    rows = detail.rows;
  }}
/>
