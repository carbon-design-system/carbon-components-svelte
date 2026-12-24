<script lang="ts">
  import RangeSlider from "carbon-components-svelte/Slider/RangeSlider.svelte";

  export let minGap = 0;
  export let value = 20;
  export let valueUpper = 80;
  export let onchange: (() => void) | undefined = undefined;
  export let oninput: (() => void) | undefined = undefined;
  let min = 0;
  let max = 100;
</script>

<RangeSlider
  bind:value
  bind:valueUpper
  {min}
  {max}
  {minGap}
  labelText="Price"
  on:change={() => onchange?.()}
  on:input={() => oninput?.()}
/>
<button type="button" on:click={() => (max = 50)}>Shrink max</button>
<button type="button" on:click={() => (max = 65)}>Grow max partway</button>
<button type="button" on:click={() => (max = 100)}>Restore max</button>
<button
  type="button"
  on:click={() => {
    min = 30;
    max = 60;
  }}>Narrow interval</button
>
<button
  type="button"
  on:click={() => {
    min = 0;
    max = 100;
  }}>Restore interval</button
>
<button type="button" on:click={() => (valueUpper = 40)}
  >Set upper programmatically</button
>
<output data-testid="bound-values">{value} to {valueUpper}</output>
