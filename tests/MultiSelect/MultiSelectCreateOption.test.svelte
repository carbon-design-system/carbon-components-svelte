<script lang="ts">
  import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
  import type { ItemSearch } from "carbon-components-svelte/utils/match-words.js";

  type Item = { id: string; text: string };

  export let items: Item[] = [
    { id: "0", text: "Slack" },
    { id: "1", text: "Email" },
    { id: "2", text: "Fax" },
  ];
  export let selectedIds: string[] = [];
  export let allowCustomValue = true;
  export let maxSelectedItems: number | undefined = undefined;
  export let virtualize: boolean | undefined = undefined;
  export let search: ItemSearch<Item> | undefined = undefined;
  export let onCreate: (text: string) => void = () => {};

  function handleCreate(event: CustomEvent<string>) {
    const text = event.detail;
    onCreate(text);
    items = [...items, { id: text, text }];
    selectedIds = [...selectedIds, text];
  }
</script>

<MultiSelect
  {items}
  bind:selectedIds
  {allowCustomValue}
  {maxSelectedItems}
  {virtualize}
  {search}
  filterable
  labelText="Contact"
  on:create={handleCreate}
/>
