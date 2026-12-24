<script>
  import { MultiSelect } from "carbon-components-svelte";

  let items = [
    { id: "backend", text: "backend" },
    { id: "customer-facing", text: "customer-facing" },
    { id: "frankfurt", text: "frankfurt" },
    { id: "nightly", text: "nightly" },
  ];
  let selectedIds = ["backend"];
</script>

<MultiSelect
  filterable
  allowCustomValue
  labelText="Labels"
  placeholder="Find or create a label"
  helperText="Type a new name and choose Create to add it to the list"
  {items}
  bind:selectedIds
  on:create={(e) => {
    const text = e.detail;
    items = [...items, { id: text, text }];
    selectedIds = [...selectedIds, text];
  }}
/>
