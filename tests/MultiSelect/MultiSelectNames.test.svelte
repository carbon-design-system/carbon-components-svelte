<script lang="ts">
  import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<MultiSelect>;

  export let items: Props["items"] = [];
  export let selectedIds: string[] = [];
  export let filterable = false;
  export let readonly = false;
  export let maxSelectedItems: number | undefined = undefined;
  export let selectAllText: Props["selectAllText"] = undefined;
  export let onClear: () => void = () => {};
</script>

<MultiSelect
  {items}
  bind:selectedIds
  {filterable}
  {readonly}
  {maxSelectedItems}
  {selectAllText}
  selectionDisplay="names"
  labelText="Servers"
  label="Choose servers"
  placeholder="Search servers"
  on:clear={onClear}
/>
