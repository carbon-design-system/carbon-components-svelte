<script lang="ts">
  import ActionBarButton from "carbon-components-svelte/ActionBar/ActionBarButton.svelte";
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Figure from "carbon-components-svelte/Figure/Figure.svelte";
  import type { ComponentProps } from "svelte";

  export let props: ComponentProps<Figure> = {};
  export let open = false;
  export let tableTitle = "";
  export let onCopy = () => {};
  export let onCopyError = () => {};

  const headers = [{ key: "node", value: "Node" }] as const;
  const rows = [
    { id: "a", node: "worker-fra-03" },
    { id: "b", node: "worker-ams-01" },
  ];
</script>

<Figure
  titleText="Highest memory"
  descriptionText="Top 1 of 2 nodes"
  {...props}
  bind:open
  on:copy={onCopy}
  on:copy:error={onCopyError}
>
  <ActionBarButton slot="actions" labelText="Print" iconOnly={false} />
  <DataTable title={tableTitle} {headers} rows={rows.slice(0, 1)} />
  <DataTable slot="expanded" {headers} {rows} />
</Figure>
<output>{open}</output>
