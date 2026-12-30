<script lang="ts">
  import FlameGraph from "carbon-components-svelte/viz/FlameGraph/FlameGraph.svelte";

  export let root: string | number | null = null;
  export let direction: "up" | "down" = "up";

  const data = [
    { id: "main", parent: null, ms: 100 },
    { id: "render", parent: "main", ms: 60 },
    { id: "layout", parent: "render", ms: 35 },
    { id: "fetch", parent: "main", ms: 30 },
  ];
</script>

<FlameGraph
  {data}
  id="id"
  parent="parent"
  value="ms"
  title="Profile"
  selectable
  bind:root
  {direction}
  on:select={(e) => {
    root = e.detail.id;
  }}
/>
