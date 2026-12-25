<script lang="ts">
  import { TextChange, Tile, ValueChange } from "carbon-components-svelte";

  if (new URLSearchParams(window.location.search).get("theme") === "g100") {
    document.documentElement.classList.add("bx--g100");
  }

  const before =
    "On 11 January the two small nodes get more memory. Until then the batch starts at 02:00, and the report arrives two hours later.";
  const after =
    "On 11 January the nodes worker-fra-03 and worker-fra-07 get more memory. Until then the batch starts at 04:00, and the report arrives two hours later.";
</script>

<main>
  <h1>Changes</h1>
  <p>Memory: <ValueChange from="8 GiB" to="12 GiB" data-testid="value" /></p>
  <div dir="rtl" lang="ar">
    <p>الذاكرة: <ValueChange from="8 GiB" to="12 GiB" data-testid="rtl" /></p>
  </div>
  <Tile><TextChange {before} {after} data-testid="closed" /></Tile>
  <Tile><TextChange showBefore {before} {after} data-testid="open" /></Tile>
</main>

<style>
  main {
    display: grid;
    max-inline-size: 32rem;
    gap: 1rem;
  }
</style>
