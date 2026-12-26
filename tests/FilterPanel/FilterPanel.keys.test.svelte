<script lang="ts">
  import FilterPanel from "carbon-components-svelte/FilterPanel/FilterPanel.svelte";
  import { defineFacets } from "carbon-components-svelte/FilterPanel/filter-model.js";

  const facets = defineFacets([
    {
      key: "service group",
      label: "Service group",
      type: "list",
      options: [{ value: "AI and analytics" }],
    },
  ]);
</script>

<FilterPanel {facets} />
