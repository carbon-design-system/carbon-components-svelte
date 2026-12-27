<script>
  import { MultiSelect } from "carbon-components-svelte";

  const items = Array.from({ length: 10_000 }, (_, i) => ({
    id: i,
    text: `SKU-${i + 1}`,
  }));
</script>

<MultiSelect
  virtualize={{ overscan: 100 }}
  filterable
  labelText="High overscan (10,000 items, overscan: 100)"
  {items}
  selectedIds={[1000]}
/>
