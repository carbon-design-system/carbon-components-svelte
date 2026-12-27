<script>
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
  import { writable } from "svelte/store";

  const allHeaders = [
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
    id: name,
    name,
    region,
    owner,
    plan,
    actual,
    percent: Math.round((100 * actual) / plan),
  }));

  const start = {
    search: "",
    sortKey: null,
    sortDirection: "none",
    page: 1,
    pageSize: 5,
    columns: toColumnSettings(allHeaders),
  };

  // A copy, as the table changes it and the first view keeps `start`.
  const table = writable({ ...start });

  let views = [
    { id: "all", name: "All cost centers", locked: true, state: start },
    { id: "emea", name: "EMEA", shared: false, state: { search: "EMEA" } },
    {
      id: "over",
      name: "Over plan",
      shared: true,
      state: { sortKey: "percent", sortDirection: "descending" },
    },
  ];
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
  <Toolbar>
    <ToolbarViews
      {table}
      bind:views
      shareText="Share with Finance"
      linkTo={(state) =>
        `${location.href.split("?")[0]}?search=${encodeURIComponent(state.search)}`}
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
