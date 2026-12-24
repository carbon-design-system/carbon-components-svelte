<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarColumnSettings from "carbon-components-svelte/DataTable/ToolbarColumnSettings.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import type { ComponentProps } from "svelte";

  export let headers: ComponentProps<ToolbarColumnSettings>["headers"] = [
    { key: "id", value: "Order", columnPinned: "start" },
    { key: "supplier", value: "Supplier" },
    { key: "owner", value: "Owner" },
    { key: "site", value: "Site" },
    { key: "actions", value: "Actions", empty: true, columnPinned: "end" },
  ];
  export let defaultSettings: ComponentProps<ToolbarColumnSettings>["defaultSettings"] =
    undefined;
  export let lockedKeys: ComponentProps<ToolbarColumnSettings>["lockedKeys"] =
    [];
  export let resizable = false;
  export let columnWidths: Record<string, number> = {};
  export let resize: (event: CustomEvent) => void = () => {};
  export let change: (event: CustomEvent) => void = () => {};
  export let close: (event: CustomEvent) => void = () => {};
</script>

<DataTable
  {headers}
  {resizable}
  bind:columnWidths
  on:resize={resize}
  rows={[{ id: "PO-1", supplier: "Halden", owner: "Ana Silva", site: "Oslo" }]}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarColumnSettings
        bind:headers
        {defaultSettings}
        {lockedKeys}
        on:change={change}
        on:close={close}
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
