<script lang="ts">
  import { TimePicker } from "carbon-components-svelte";

  let starts = "02:00";
  let ends = "03:30";
  let night = "14:00";
  let empty = "";
</script>

<div style="display: grid; gap: 1.5rem; padding: 1rem;">
  <div class="row">
    <TimePicker parse labelText="Opens" bind:value={empty} />
    <TimePicker parse labelText="Öffnet" locale="de" value="14:30" />
    <TimePicker
      parse
      labelText="Night shift"
      min="20:00"
      max="04:00"
      bind:value={night}
    />
  </div>
  <div class="row fluid">
    <TimePicker fluid parse labelText="Starts" bind:value={starts} />
    <TimePicker fluid parse labelText="Ends" after={starts} bind:value={ends} />
    <TimePicker
      fluid
      parse
      labelText="Night shift"
      min="20:00"
      max="04:00"
      bind:value={night}
    />
  </div>
  <div class="row" style="min-height: 19rem;">
    <TimePicker parse labelText="Starts" bind:value={starts} />
    <TimePicker
      parse
      id="ends"
      labelText="Ends"
      after={starts}
      bind:value={ends}
    />
  </div>
  <output data-testid="value">{starts} {ends} {night} {empty}</output>
</div>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 1rem;
  }

  .row > :global(*) {
    flex: 0 1 12rem;
  }

  .fluid {
    gap: 1px;
  }

  .fluid > :global(*) {
    flex-basis: 16rem;
  }
</style>
