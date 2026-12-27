<script lang="ts">
  import Select from "carbon-components-svelte/Select/Select.svelte";
  import SelectItem from "carbon-components-svelte/Select/SelectItem.svelte";

  export let values: string[] = [];
  export let selected: string | undefined = undefined;
</script>

<Select labelText="Select label" bind:selected>
  {#each values as value}
    <SelectItem {value} />
  {/each}
</Select>
<output data-testid="selected">{selected}</output>
