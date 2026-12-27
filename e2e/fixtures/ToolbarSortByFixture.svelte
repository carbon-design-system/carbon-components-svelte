<script lang="ts">
  import {
    DataTable,
    TableColumnMenu,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    ToolbarSortBy,
  } from "carbon-components-svelte";
  import type { DataTableSortRule } from "carbon-components-svelte/DataTable/DataTable.svelte";

  const params = new URLSearchParams(location.search);
  const size = params.get("size") as "compact" | "short" | "tall" | null;
  const resizable = params.has("resizable");
  const headers = [
    { key: "warehouse", value: "Warehouse" },
    { key: "supplier", value: "Supplier" },
    { key: "total", value: "Total", kind: "number" },
    { key: "due", value: "Due" },
  ] as const;
  const rows = [
    ["Rotterdam", "Müller Metall", 48_200, "2027-01-14"],
    ["Hamburg", "Globex Tools", 12_640, "2027-01-08"],
    ["Rotterdam", "Initech Paper", 3_180, "2027-01-20"],
    ["Hamburg", "Müller Metall", 27_900, "2027-01-11"],
    ["Rotterdam", "Globex Tools", 48_200, "2027-01-09"],
    ["Gdańsk", "Initech Paper", 9_450, "2027-01-17"],
    ["Hamburg", "Initech Paper", 5_320, "2027-01-30"],
  ].map(([warehouse, supplier, total, due], i) => ({
    id: `PO-${1000 + i}`,
    warehouse,
    supplier,
    total,
    due,
  }));

  let sortBy: ReadonlyArray<DataTableSortRule<(typeof rows)[number]>> =
    params.has("unsorted")
      ? []
      : [
          { key: "warehouse", direction: "ascending" },
          { key: "total", direction: "descending" },
        ];
</script>

<main style:padding="2rem" style:max-inline-size="52rem">
  <DataTable
    title="Purchase orders"
    sortable
    {resizable}
    {headers}
    {rows}
    size={size ?? undefined}
    bind:sortBy
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
        <ToolbarSortBy
          open={params.has("open")}
          columnTypes={{ due: "date" }}
        />
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="headerMenu" let:header>
      {#if params.has("menu")}<TableColumnMenu {header} />{/if}
    </svelte:fragment>
  </DataTable>
</main>
