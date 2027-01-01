<script lang="ts">
  import { MultiSelect, Stack } from "carbon-components-svelte";

  const items = [
    "Slack",
    "Email",
    "Fax",
    "Phone call",
    "Text message",
    "Letter",
  ].map((text, index) => ({ id: String(index), text }));
  const props = {
    type: "inline",
    selectionDisplay: "tags",
    labelText: "Contact",
    label: "Choose",
    items,
  } as const;
  const all = items.map(({ id }) => id);
</script>

<div data-testid="label">
  <MultiSelect {...props} selectedIds={all} helperText="How we reach you" />
</div>
<div data-testid="no-label">
  <MultiSelect {...props} hideLabel selectedIds={all} />
</div>
<div data-testid="collapse">
  <MultiSelect {...props} tagOverflow="collapse" selectedIds={all} />
</div>
<Stack>
  {#each [0, 1, 3, 6] as count (count)}
    <MultiSelect
      {...props}
      labelText="Ports of call"
      selectedIds={all.slice(0, count)}
    />
  {/each}
</Stack>
<div data-testid="none">
  <MultiSelect {...props} selectionDisplay="count" selectedIds={all} />
</div>
