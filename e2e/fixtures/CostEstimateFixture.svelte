<script lang="ts">
  import CostEstimate from "../../docs/src/pages/framed/CostEstimate/CostEstimate.svelte";

  // The layout sweep measures the prices, not their skeleton.
  if (!sessionStorage.getItem("delay")) sessionStorage.setItem("delay", "0");
</script>

<CostEstimate />
