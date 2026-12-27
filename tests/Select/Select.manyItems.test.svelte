<script lang="ts">
  import Select from "carbon-components-svelte/Select/Select.svelte";
  import SelectItem from "carbon-components-svelte/Select/SelectItem.svelte";

  export let onUpdate: (detail: unknown) => void = () => {};

  const values = Array.from({ length: 40 }, (_, index) => index);
</script>

<Select
  id="many-numeric-items"
  labelText="Select label"
  on:update={(e) => onUpdate(e.detail)}
>
  {#each values as value (value)}
    <SelectItem {value} text={`Option ${value}`} />
  {/each}
</Select>
