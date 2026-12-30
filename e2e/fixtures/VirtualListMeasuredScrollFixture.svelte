<script lang="ts">
  import { VirtualList } from "carbon-components-svelte";

  // Rows are taller than the 40px estimate, and the heights differ, so
  // measuring a row above the reader moves the rows below it.
  // With `?wraps`, most rows match the estimate and a few are much taller, as
  // in a log, so the average grows as they come into view.
  const wraps = new URLSearchParams(location.search).has("wraps");
  const items = Array.from({ length: wraps ? 5000 : 2000 }, (_, i) => ({
    id: i,
    height: wraps ? (i % 9 === 0 ? 60 : 20) : 60 + (i % 5) * 20,
  }));
</script>

<VirtualList
  data-testid="list"
  {items}
  itemHeight={wraps ? 20 : 40}
  containerHeight={300}
  measured
  getKey={(item) => item.id}
  let:item
  let:index
>
  <div class="row" data-row={index} style:height="{item.height}px">
    Row {index + 1}
  </div>
</VirtualList>
