<script lang="ts">
  import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
  import type { ComponentProps } from "svelte";

  type MeasuredItem = {
    id: string;
    text: string;
    height: number;
    isSelectAll?: boolean;
  };

  export let items: MeasuredItem[] = [];
  export let virtualize: ComponentProps<MultiSelect>["virtualize"] = undefined;
  export let wrapOptions: ComponentProps<MultiSelect>["wrapOptions"] = false;
</script>

<!-- The height each option renders at travels on the option itself, so the
     suite's stubbed ResizeObserver can report a different one per item — which
     is the only way heights held against the wrong option are observable. -->
<MultiSelect
  labelText="Items"
  label="Items"
  portalMenu={false}
  {items}
  sortItem={false}
  {virtualize}
  {wrapOptions}
  let:item
>
  <span data-measured-height={item.height}>{item.text}</span>
</MultiSelect>
