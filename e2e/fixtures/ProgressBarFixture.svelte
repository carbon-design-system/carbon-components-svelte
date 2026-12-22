<script lang="ts">
  import { Meter, ProgressBar } from "carbon-components-svelte";
</script>

<div style="width: 400px; display: grid; gap: 2rem;">
  {#each ["default", "inline", "indented"] as const as kind}
    <ProgressBar
      data-testid="hidden-label-{kind}"
      {kind}
      value={40}
      hideLabel
      labelText="Sync progress"
      helperText="40 of 100 records synced"
    />
  {/each}
  <ProgressBar
    data-testid="value-text"
    value={25}
    labelText="Setup"
    valueText="1 of 4 complete"
  />
</div>

<section style="max-width: 400px">
  <Meter
    data-testid="meter"
    labelText="Storage used"
    value={30}
    thresholds={{ warning: 70 }}
    showThresholds
  />
</section>

<section style="max-width: 144px; word-break: break-word;">
  <Meter
    data-testid="meter-narrow"
    labelText="Answers match the reviewed ones"
    value={92}
    valueText="92%"
  />
</section>
