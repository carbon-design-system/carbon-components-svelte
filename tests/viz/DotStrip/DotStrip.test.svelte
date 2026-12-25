<script lang="ts">
  import DotStrip from "carbon-components-svelte/viz/DotStrip/DotStrip.svelte";

  export let values: (number | null)[] = [2, 1, null, 8];
</script>

<DotStrip
  {values}
  domain={[0, 4]}
  ticks={[1, 2]}
  marker={3}
  highlightAbove={3}
  format={(v) => `€${v}`}
  label="Cost per run"
  data-testid="basic"
/>
<DotStrip {values} data-testid="decorative" />
<DotStrip
  {values}
  marker={5}
  highlightAbove={3}
  translations={{
    count: "Anzahl",
    range: "Bereich",
    highlighted: "hervorgehoben",
    marker: "Grenze",
  }}
  label="Kosten"
  data-testid="translated"
/>
<DotStrip values={[]} label="No runs" data-testid="empty" />
