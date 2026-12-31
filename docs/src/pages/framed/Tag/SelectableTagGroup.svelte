<script>
  import {
    SelectableTag,
    SelectableTagGroup,
    Stack,
  } from "carbon-components-svelte";

  let selected = ["open"];
</script>

<Stack gap={5}>
  <SelectableTagGroup legendText="Status" bind:selected>
    <SelectableTag value="open">Open</SelectableTag>
    <SelectableTag value="waiting">Waiting for customer</SelectableTag>
    <SelectableTag value="escalated">Escalated</SelectableTag>
    <SelectableTag value="closed">Closed</SelectableTag>
  </SelectableTagGroup>
  <div>Selected: {selected.join(", ") || "none"}</div>
</Stack>
