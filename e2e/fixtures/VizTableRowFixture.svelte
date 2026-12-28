<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable } from "carbon-components-svelte";
  import {
    BulletChart,
    MicroFunnel,
    RadialProgress,
    RangeIndicator,
    SegmentedProgress,
    ShareOfTotal,
    StackedBar,
    TargetIndicator,
    VarianceIndicator,
  } from "carbon-components-svelte/viz";

  const headers = [
    { key: "name", value: "Cost center" },
    { key: "chart", value: "Spent this year" },
  ] as const;
  const rows = [
    ["plain", "Hardware"],
    ["selected", "Training"],
    ["highlighted", "Travel"],
  ].map(([id, name]) => ({ id, name, chart: 94 }));
  const stages = [
    { id: "asked", label: "Asked", value: 400 },
    { id: "paid", label: "Paid", value: 94 },
  ];
</script>

<DataTable
  radio
  selectedRowIds={["selected"]}
  highlightedRowIds={["highlighted"]}
  {headers}
  {rows}
>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "chart"}
      {@const label = `${row.name}, spent`}
      <div data-testid={row.id} style="padding-block: 0.5rem;">
        <TargetIndicator value={94} target={400} showValue={false} {label} />
        <BulletChart value={94} target={300} max={400} {label} />
        <ShareOfTotal value={94} total={400} {label} />
        <StackedBar
          data={[{ id: "spent", label: "Spent", value: 94 }]}
          max={400}
          {label}
        />
        <SegmentedProgress value={1} max={4} {label} />
        <RangeIndicator
          value={94}
          quartiles={[60, 120, 240]}
          max={400}
          {label}
        />
        <VarianceIndicator value={94} max={400} {label} />
        <MicroFunnel {stages} variant="completion" {label} />
        <RadialProgress value={24} {label} />
      </div>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
