<script lang="ts">
  import {
    applyColumnSettings,
    DataTable,
    Pagination,
    toColumnSettings,
    Toolbar,
    ToolbarColumnSettings,
    ToolbarContent,
    ToolbarSearch,
    ToolbarViews,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";
  import { writable } from "svelte/store";

  // `?changed` sorts the table, `?long` has many views and a long name.
  const params = new URLSearchParams(location.search);

  const allHeaders: ComponentProps<DataTable>["headers"] = [
    { key: "name", value: "Cost center", width: "14rem" },
    { key: "region", value: "Region", width: "10rem" },
    { key: "owner", value: "Owner", width: "10rem" },
    { key: "plan", value: "Year plan", width: "9rem", kind: "number" },
    { key: "actual", value: "Actual", width: "9rem", kind: "number" },
    { key: "percent", value: "Percent used", width: "9rem", kind: "number" },
  ];

  const rows = [
    ["Cloud operations", "Americas", "Ana Silva", 4977, 5742],
    ["Developer tools", "Asia Pacific", "Kofi Mensah", 5064, 5792],
    ["Data platform", "EMEA", "Yusuf Demir", 3931, 4469],
    ["Procurement", "Americas", "Ana Silva", 4830, 4986],
    ["Customer care", "Asia Pacific", "Priya Rao", 3466, 3377],
    ["Legal", "EMEA", "Mei Tan", 4918, 4418],
    ["Payments", "Asia Pacific", "Priya Rao", 2885, 2977],
    ["Identity", "EMEA", "Mei Tan", 3205, 3288],
  ].map(([name, region, owner, plan, actual]) => ({
    id: String(name),
    name,
    region,
    owner,
    plan,
    actual,
    percent: Math.round((100 * Number(actual)) / Number(plan)),
  }));

  const start = {
    search: "",
    sortKey: null as string | null,
    sortDirection: "none" as "none" | "ascending" | "descending",
    page: 1,
    pageSize: 5,
    columns: toColumnSettings(allHeaders),
  };

  const table = writable({
    ...start,
    ...(params.has("changed") && {
      sortKey: "percent",
      sortDirection: "descending" as const,
    }),
  });

  let views: ComponentProps<ToolbarViews<typeof start>>["views"] = [
    { id: "all", name: "All cost centers", locked: true, state: start },
    {
      id: "q4",
      name: params.has("long")
        ? "Quarter 4 review for the finance committee, December"
        : "Q4 review",
      shared: false,
      state: { search: "" },
    },
    { id: "emea", name: "EMEA", shared: false, state: { search: "EMEA" } },
    {
      id: "over",
      name: "Over plan",
      shared: true,
      state: { sortKey: "percent", sortDirection: "descending" },
    },
    ...(params.has("long")
      ? Array.from({ length: 20 }, (_, i) => ({
          id: `region-${i}`,
          name: `Region ${i + 1}`,
          shared: true,
          state: {},
        }))
      : []),
  ];
  let selectedId: string | undefined = params.get("view") ?? "all";
  let filteredRowIds = rows.map(({ id }) => id);

  $: headers = applyColumnSettings(allHeaders, $table.columns);
</script>

<DataTable
  size="short"
  sortable
  fixedLayout
  {headers}
  {rows}
  bind:sortKey={$table.sortKey}
  bind:sortDirection={$table.sortDirection}
  page={$table.page}
  pageSize={$table.pageSize}
>
  <Toolbar size={params.has("tall") ? "default" : undefined}>
    <ToolbarViews
      {table}
      bind:views
      bind:selectedId
      shareText="Share with Finance"
      linkTo={(state) => `https://example.com/centers?q=${state.search}`}
    />
    <ToolbarContent>
      <ToolbarSearch
        bind:value={$table.search}
        shouldFilterRows
        bind:filteredRowIds
      />
      <ToolbarColumnSettings
        {headers}
        lockedKeys={["name"]}
        defaultSettings={start.columns}
        on:change={({ detail }) => {
          $table.columns = detail.settings;
        }}
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
<Pagination
  bind:page={$table.page}
  bind:pageSize={$table.pageSize}
  totalItems={filteredRowIds.length}
  pageSizes={[5, 10]}
/>
