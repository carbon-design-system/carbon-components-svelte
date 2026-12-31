<script lang="ts">
  import {
    SelectableTag,
    SelectableTagGroup,
    Stack,
  } from "carbon-components-svelte";

  const statuses = ["Open", "Waiting for customer", "Escalated", "Closed"];
  let selected: ReadonlyArray<string | number> = ["Open", "Escalated"];
</script>

<main style="max-width: 20rem; padding: 1rem;">
  <Stack gap={6}>
    <SelectableTagGroup legendText="Status" bind:selected>
      {#each statuses as status (status)}
        <SelectableTag value={status}>{status}</SelectableTag>
      {/each}
    </SelectableTagGroup>
    <SelectableTagGroup
      legendText="Region"
      selectionMode="single"
      size="sm"
      selected={["eu"]}
    >
      <SelectableTag value="eu">Europe</SelectableTag>
      <SelectableTag value="us">United States</SelectableTag>
      <SelectableTag value="ap" disabled>Asia Pacific</SelectableTag>
    </SelectableTagGroup>
    <SelectableTagGroup legendText="Team" disabled selected={["a"]}>
      <SelectableTag value="a">Payments</SelectableTag>
      <SelectableTag value="b">Risk</SelectableTag>
    </SelectableTagGroup>
  </Stack>
</main>
