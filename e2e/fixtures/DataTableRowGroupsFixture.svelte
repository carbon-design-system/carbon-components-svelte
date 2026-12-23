<script lang="ts">
  import { DataTable, LayoutDirection } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);
  const size = (params.get("size") ?? undefined) as "compact" | undefined;

  const money = (value: number) => value.toLocaleString("en-US");
  const center = (
    region: string,
    name: string,
    owner: string,
    plan: number,
    actual: number,
  ) => ({ id: name, region, name, owner, plan, actual });

  const rows = [
    center("Americas", "Sales, United States", "M. Alvarez", 4820, 4975),
    center("Americas", "Support, Canada", "J. Tremblay", 1260, 1190),
    center("Americas", "Marketing, Brazil", "A. Souza", 940, 1015),
    center("EMEA", "Sales, Germany", "K. Vogel", 3110, 3020),
    center("EMEA", "Research, Ireland", "S. Byrne", 2480, 2655),
    center("Asia Pacific", "Sales, Japan", "H. Sato", 2875, 2790),
    center("Asia Pacific", "Support, India", "P. Rao", 1530, 1610),
    center("Asia Pacific", "Operations, Singapore", "L. Tan", 1105, 1120),
  ];
  const total = (key: "plan" | "actual") =>
    rows.reduce((sum, row) => sum + row[key], 0);

  let collapsedGroups = has("collapsed") ? ["Americas", "EMEA"] : [];
  let selectedRowIds = has("select")
    ? ["Sales, Germany", ...rows.slice(0, 3).map((row) => row.id)]
    : [];
</script>

<main style="inline-size: {params.get('width') ?? 760}px">
  <LayoutDirection dir={has("rtl") ? "rtl" : "ltr"}>
    <DataTable
      title="Budget by region"
      sortable
      {size}
      zebra={has("zebra")}
      batchSelection={has("select")}
      expandable={has("expand")}
      groupBy="region"
      headers={[
        { key: "name", value: "Cost center" },
        { key: "owner", value: "Owner" },
        {
          key: "plan",
          value: "Year plan",
          columnAlign: "end",
          display: money,
          summary: "sum",
        },
        {
          key: "actual",
          value: "Forecast",
          columnAlign: "end",
          display: money,
          summary: "sum",
        },
      ]}
      {rows}
      page={has("paged") ? 2 : 0}
      pageSize={has("paged") ? 2 : 0}
      stickyHeader={has("sticky")}
      bind:collapsedGroups
      bind:selectedRowIds
    >
      <svelte:fragment slot="expandedRow" let:row>
        Owner: {row.owner}
      </svelte:fragment>
      <svelte:fragment slot="footerCell" let:header>
        {#if header.key === "name"}
          Total
        {:else if header.key === "plan"}
          {money(total("plan"))}
        {:else if header.key === "actual"}
          {money(total("actual"))}
        {/if}
      </svelte:fragment>
    </DataTable>
  </LayoutDirection>
</main>
