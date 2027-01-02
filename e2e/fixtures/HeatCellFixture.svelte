<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable, Link, Toggletip } from "carbon-components-svelte";
  import { HeatCell, HeatLegend } from "carbon-components-svelte/viz";

  const rows = [
    { id: "a", site: "Dallas", low: 48, some: 50, mid: 65, high: 80, top: 97 },
    {
      id: "b",
      site: "Madrid",
      low: null,
      some: 55,
      mid: 70,
      high: 89,
      top: 90,
    },
  ];
  const keys = ["low", "some", "mid", "high", "top"] as const;
  const headers = [
    { key: "site" as const, value: "Data center" },
    ...keys.map((key) => ({ key, value: key, columnAlign: "end" as const })),
  ];
  const changes = [-8, -2, 0, 3, 11].map((change) => ({
    id: String(change),
    site: `Site ${change}`,
    change,
  }));
  const steps = [
    "Under 50%",
    "50 to 64%",
    "65 to 79%",
    "80 to 89%",
    "90% and over",
  ];
</script>

{#each ["blue", "teal", "warning"] as const as scale}
  <div data-testid={scale}>
    <HeatLegend
      {scale}
      labelText="Capacity used, {scale}"
      steps={scale === "warning" ? steps.slice(-1) : steps}
    />
    <DataTable
      batchSelection
      sortable
      size="short"
      selectedRowIds={["b"]}
      {headers}
      {rows}
    >
      <svelte:fragment slot="cell" let:cell>
        {#if cell.key === "site"}
          {cell.value}
        {:else}
          <HeatCell
            {scale}
            value={cell.value}
            edges={scale === "warning" ? [90] : [50, 65, 80, 90]}
          >
            {#if scale === "teal"}
              <Link href="#jobs">{cell.value}%</Link>
            {:else}
              {cell.value}%
            {/if}
          </HeatCell>
        {/if}
      </svelte:fragment>
    </DataTable>
  </div>
{/each}

<div data-testid="change">
  <HeatLegend
    scale="change"
    labelText="Change in points"
    steps={[
      "6 or more down",
      "1 to 5 down",
      "No change",
      "1 to 5 up",
      "6 or more up",
    ]}
  />
  <DataTable
    size="compact"
    groupBy={() => "All sites"}
    headers={[
      { key: "site" as const, value: "Data center" },
      {
        key: "change",
        value: "Since May",
        columnAlign: "end",
        summary: "sum",
      },
    ]}
    rows={changes}
  >
    <svelte:fragment slot="cell" let:cell>
      {#if cell.key === "change"}
        <HeatCell scale="change" value={cell.value} edges={[1, 6]} />
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="groupCell" let:value>
      <HeatCell scale="change" {value} edges={[1, 6]} />
    </svelte:fragment>
  </DataTable>
</div>

<table class="bx--data-table" data-testid="note">
  <tbody>
    <tr>
      <td>
        <HeatCell scale="teal" value={97} edges={[50, 65, 80, 90]}>
          <Toggletip iconDescription="Estimated"
            >Two days are missing. <Link href="#runs">Show the runs</Link
            ></Toggletip
          >
          <Link inline muted href="#jobs">97%</Link>
          <Link disabled href="#queue">3 more</Link>
        </HeatCell>
      </td>
    </tr>
  </tbody>
</table>
