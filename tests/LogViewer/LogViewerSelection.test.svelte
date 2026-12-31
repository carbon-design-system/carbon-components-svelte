<svelte:options accessors />

<script lang="ts">
  import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
  import type { ComponentEvents, ComponentProps } from "svelte";

  type Props = ComponentProps<LogViewer>;

  export let items: NonNullable<Props["items"]> = [];
  export let selection: Props["selection"] = null;
  export let selectedItems: Props["selectedItems"] = [];
  export let minLevel: Props["minLevel"] = undefined;
  export let onselect: (
    event: ComponentEvents<LogViewer>["select"],
  ) => void = () => {};

  let log: LogViewer;

  export const getText = (options?: { columns?: boolean }) =>
    log.getText(options);
</script>

<LogViewer
  bind:this={log}
  followEnd={false}
  timeZone="Europe/Berlin"
  {items}
  {minLevel}
  bind:selection
  bind:selectedItems
  on:select={onselect}
/>
