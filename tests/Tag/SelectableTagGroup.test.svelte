<script lang="ts">
  import SelectableTag from "carbon-components-svelte/Tag/SelectableTag.svelte";
  import SelectableTagGroup from "carbon-components-svelte/Tag/SelectableTagGroup.svelte";
  import type { ComponentProps } from "svelte";

  export let selected: ReadonlyArray<string | number> = [];
  export let group: Partial<ComponentProps<SelectableTagGroup>> = {};
  export let tags = ["open", "waiting", "closed"];
  export let disabledTag = "";
  export let onChange: (
    values: ReadonlyArray<string | number>,
  ) => void = () => {};
  export let onTagChange: (detail: { selected: boolean }) => void = () => {};
</script>

<form data-testid="form">
  <SelectableTagGroup
    legendText="Status"
    name="status"
    {...group}
    bind:selected
    on:change={({ detail }) => onChange(detail)}
  >
    {#each tags as tag (tag)}
      <SelectableTag
        value={tag}
        disabled={tag === disabledTag}
        on:change={({ detail }) => onTagChange(detail)}>{tag}</SelectableTag
      >
    {/each}
  </SelectableTagGroup>
</form>
<p data-testid="selected">{selected.join(" ")}</p>
