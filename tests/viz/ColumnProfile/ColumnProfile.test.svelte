<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { DataTableHeader } from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
  import ColumnProfile from "carbon-components-svelte/viz/ColumnProfile/ColumnProfile.svelte";
  import type { ColumnProfileData } from "carbon-components-svelte/viz/ColumnProfile/column-profile.js";

  export let headers: ReadonlyArray<DataTableHeader> = [
    { key: "id", value: "Order" },
    { key: "status", value: "Status" },
    { key: "center", value: "Cost center" },
  ];
  export let rows: ReadonlyArray<{ id: string; [key: string]: unknown }> = [
    { id: "PO-1", status: "Delivered", center: "CC-1" },
    { id: "PO-2", status: "Draft", center: null },
    { id: "PO-3", status: "Delivered", center: "CC-2" },
    { id: "PO-4", status: "Delivered", center: null },
  ];
  export let filters: ReadonlyArray<DataTableFilter> = [];
  /** Counts from a server, by column. */
  export let profiles: Record<string, ColumnProfileData> = {};
  export let onselect: (filter: DataTableFilter | null) => void = () => {};
  export let onfilter: (event: Event) => void = () => {};
</script>

<DataTable {headers} {rows} bind:filters on:filter={onfilter}>
  <svelte:fragment slot="headerBelow" let:header>
    <ColumnProfile
      {header}
      profile={profiles[header.key]}
      locale="en-US"
      on:select={({ detail }) => onselect(detail)}
    />
  </svelte:fragment>
</DataTable>
