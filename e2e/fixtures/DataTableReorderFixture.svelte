<script lang="ts">
  import { DataTable } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const many = Number(params.get("many") ?? 0);

  const STEPS = [
    ["Open a bridge with the on-call leads", "Ana Silva", "Slack", 5],
    ["Put up the status page notice", "Kofi Mensah", "Statuspage", 3],
    ["Stop scheduled jobs in us-south", "Mei Tan", "Workload Automation", 4],
    ["Check replication lag", "Priya Rao", "Db2", 2],
    ["Drain traffic from us-south", "Yusuf Demir", "Internet Services", 10],
    ["Take a final Db2 backup", "Priya Rao", "Db2", 12],
    ["Promote the replica in eu-de", "Priya Rao", "Db2", 6],
    ["Point the apps to eu-de", "Mei Tan", "Code Engine", 5],
  ] as const;
  const PHASES = ["Prepare", "Fail over"];

  let rows = (
    many
      ? Array.from({ length: many }, (_, i) => STEPS[i % STEPS.length])
      : STEPS
  ).map(([step, owner, system, minutes], i) => ({
    id: `s${i + 1}`,
    step: many ? `${step}, part ${i + 1}` : step,
    owner,
    system,
    minutes,
    phase: PHASES[i < 4 ? 0 : 1],
  }));

  const headers = [
    { key: "step", value: "Step" },
    { key: "owner", value: "Owner" },
    { key: "system", value: "System" },
    { key: "minutes", value: "Minutes", columnAlign: "end" },
  ] as const;
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <DataTable
    reorderable
    sortable
    {headers}
    {rows}
    size={(params.get("size") ??
      undefined) as ComponentProps<DataTable>["size"]}
    expandable={params.has("expandable")}
    groupBy={params.has("groups") ? "phase" : undefined}
    stickyHeader={params.has("sticky")}
    virtualize={params.has("virtual") ? { containerHeight: 400 } : undefined}
    on:row:move={({ detail }) => {
      rows = detail.rows;
    }}
  >
    <svelte:fragment slot="expandedRow" let:row>{row.system}</svelte:fragment>
  </DataTable>
</main>
