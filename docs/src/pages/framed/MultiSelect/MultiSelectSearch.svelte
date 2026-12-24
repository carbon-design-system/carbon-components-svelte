<script>
  import { matchWords, MultiSelect } from "carbon-components-svelte";

  // Try "prod db", "cahce", or "sao".
  const items = [
    { id: "0", text: "db-prod-frankfurt-01" },
    { id: "1", text: "db-prod-são-paulo-01" },
    { id: "2", text: "db-test-frankfurt-01" },
    { id: "3", text: "old-db-prod-dallas-01" },
    { id: "4", text: "cache-prod-frankfurt-01" },
    { id: "5", text: "cache-prod-dallas-01" },
    { id: "6", text: "web-prod-são-paulo-01" },
    { id: "7", text: "web-test-dallas-01" },
  ];
</script>

<MultiSelect
  filterable
  labelText="Servers"
  placeholder="Search servers"
  emptyText={(value) =>
    `Nothing for "${value}". Try a part of the name, or fewer words.`}
  {items}
  search={matchWords}
/>
