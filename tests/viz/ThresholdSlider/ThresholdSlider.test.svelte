<script lang="ts">
  import ThresholdSlider from "carbon-components-svelte/viz/ThresholdSlider/ThresholdSlider.svelte";

  export let max: number;
  export let value: number;
</script>

<form aria-label="Rule">
  <ThresholdSlider
    {...$$restProps}
    bind:value
    on:input={() => {
      value = Math.min(value, max);
    }}
  />
</form>
