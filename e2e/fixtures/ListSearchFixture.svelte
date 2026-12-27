<script lang="ts">
  import { ComboBox, matchWords, MultiSelect } from "carbon-components-svelte";

  const kinds = ["db", "web", "cache", "old-db"];
  const stages = ["prod", "test"];
  const cities = ["Frankfurt", "São Paulo", "Dallas"];

  const servers = Array.from({ length: 200 }, (_, i) => ({
    id: `s${i}`,
    text: `${kinds[i % 4]}-${stages[i % 2]}-${String(i).padStart(4, "0")}`,
  }));
  const regions = cities.map((text) => ({ id: text, text }));
</script>

<ComboBox
  labelText="Server"
  placeholder="Search servers"
  items={servers}
  recentIds={["s7", "s12"]}
  search={matchWords}
/>

<div style="margin-top: 26rem">
  <MultiSelect
    filterable
    labelText="Regions"
    placeholder="Search regions"
    items={regions}
    search={matchWords}
  />
</div>
