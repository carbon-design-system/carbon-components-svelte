<script lang="ts">
  import CellGraphic from "carbon-components-svelte/viz/CellGraphic/CellGraphic.svelte";
  import ScaleHeader from "carbon-components-svelte/viz/CellGraphic/ScaleHeader.svelte";

  const percent = { style: "percent" } as const;
</script>

<CellGraphic
  kind="trend"
  values={[1000, 1010, 1240, null]}
  description="highest 1,240"
  data-testid="trend"
/>
<CellGraphic value={0.004} max={0.3} format={percent} data-testid="share" />
<CellGraphic
  kind="target"
  value={1.3}
  max={1.5}
  format={percent}
  data-testid="over"
/>
<CellGraphic
  kind="target"
  value={1}
  max={1.5}
  format={percent}
  data-testid="at-limit"
/>
<CellGraphic
  kind="change"
  value={0.055}
  max={0.06}
  format={{ style: "percent", maximumFractionDigits: 1 }}
  data-testid="change"
/>
<CellGraphic value={null} data-testid="missing" />
<CellGraphic value={3} hideGraphic data-testid="number-only" />

<ScaleHeader kind="trend" start="Jan" end="Dec" data-testid="trend-header">
  Cost
</ScaleHeader>
<ScaleHeader max={0.3} format={percent} data-testid="share-header">
  Share
</ScaleHeader>
<ScaleHeader
  kind="target"
  max={1.25}
  format={percent}
  data-testid="target-header"
>
  Budget
</ScaleHeader>
<ScaleHeader
  kind="change"
  max={0.06}
  format={percent}
  data-testid="change-header"
>
  Change
</ScaleHeader>
