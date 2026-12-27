<script>
  import { ComboBox } from "carbon-components-svelte";

  const items = Array.from({ length: 100 }, (_, i) => ({
    id: i,
    text: `Ticket #${i + 1}`,
  }));
</script>

<ComboBox
  virtualize={{ threshold: 200 }}
  labelText="Custom threshold (threshold: 200)"
  placeholder="Filter..."
  {items}
  shouldFilterItem={(item, value) =>
    item.text.toLowerCase().includes(value.toLowerCase())}
/>
