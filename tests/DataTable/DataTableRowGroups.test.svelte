<svelte:options accessors />

<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    id: string;
    region: string | undefined;
    name: string;
    plan: number | null;
    deals?: number;
  };
  type Props = ComponentProps<DataTable<Row>>;

  const REGION = [{ key: "region", value: "Region" }] as const;

  let table: DataTable<Row>;

  export let rows: Row[] = [
    { id: "us", region: "Americas", name: "United States", plan: 30 },
    { id: "de", region: "EMEA", name: "Germany", plan: 20 },
    { id: "ca", region: "Americas", name: "Canada", plan: 10 },
    { id: "ie", region: "EMEA", name: "Ireland", plan: 40 },
    { id: "br", region: "Americas", name: "Brazil", plan: 50 },
  ];
  export let summary:
    "sum" | "average" | "min" | "max" | ((rows: ReadonlyArray<Row>) => number) =
    "sum";
  export let extraHeaders: NonNullable<Props["headers"]> = [];
  export let sort: Props["sort"] = undefined;
  export let sortKey: Props["sortKey"] = null;
  export let sortDirection: Props["sortDirection"] = "none";
  export let sortBy: Props["sortBy"] = undefined;
  export let externalSort = false;
  export let groupBy: Props["groupBy"] = "region";
  export let collapsedGroups: Props["collapsedGroups"] = [];
  export let selectedRowIds: Props["selectedRowIds"] = [];
  export let nonSelectableRowIds: Props["nonSelectableRowIds"] = [];
  export let changes: Props["changes"] = {};
  export let batchSelection = false;
  export let radio = false;
  export let zebra = false;
  export let hideRegion = false;
  export let page = 0;
  export let pageSize = 0;
  export let virtualize: Props["virtualize"] = undefined;
  export let filterMode: Props["filterMode"] = "remove";
  export let onGroup: (detail: {
    group: string;
    collapsed: boolean;
  }) => void = () => {};

  export const refreshRow = (id: string) => table.refreshRow(id);
</script>

<DataTable
  bind:this={table}
  sortable
  headers={[
    { key: "name", value: "Name" },
    ...(hideRegion ? [] : REGION),
    {
      key: "plan",
      value: "Plan",
      summary,
      display: (value) => `$${value}`,
    },
    ...extraHeaders,
  ]}
  {rows}
  {sort}
  {sortKey}
  {sortDirection}
  {sortBy}
  {externalSort}
  {groupBy}
  {changes}
  {batchSelection}
  {radio}
  {zebra}
  {nonSelectableRowIds}
  {page}
  {pageSize}
  {virtualize}
  {filterMode}
  rowClass={({ rowIndex }) => `index-${rowIndex}`}
  bind:collapsedGroups
  bind:selectedRowIds
  on:click:group={({ detail }) => onGroup(detail)}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
    </ToolbarContent>
  </Toolbar>
</DataTable>
