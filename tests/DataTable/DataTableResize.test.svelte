<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  export let resizable = true;
  export let sortable = false;
  export let columnWidths: Record<string, number> = {};
  export let cancel = false;
  export let onEvent: (name: string, detail: unknown) => void = () => {};
  export let headers: ComponentProps<DataTable>["headers"] = [
    { key: "name", value: "Name" },
    { key: "region", value: "Region", minWidth: "6rem", maxWidth: 200 },
    { key: "owner", value: "Owner", columnResizable: false, width: "20%" },
  ];
</script>

<DataTable
  {headers}
  rows={[{ id: "a", name: "Load balancer 3", region: "us-east", owner: "Ana" }]}
  {resizable}
  {sortable}
  bind:columnWidths
  on:resize={(event) => {
    onEvent("resize", event.detail);
    if (cancel) event.preventDefault();
  }}
  on:click:header={({ detail }) => onEvent("header", detail)}
/>

<output>{JSON.stringify(columnWidths)}</output>
