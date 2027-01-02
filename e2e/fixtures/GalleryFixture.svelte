<script lang="ts">
  import Gallery from "../../docs/src/pages/framed/Gallery/Gallery.svelte";

  // The layout sweep measures the pictures, not their skeleton.
  if (!sessionStorage.getItem("delay")) sessionStorage.setItem("delay", "0");
</script>

<Gallery />
