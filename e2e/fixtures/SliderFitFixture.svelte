<script lang="ts">
  import { RangeSlider, Slider } from "carbon-components-svelte";

  let max = 100;
</script>

<!-- Sliders in boxes from narrow to wide, and full width. -->
{#each [200, 320, 600] as width}
  <div data-testid="slider-{width}" style="width: {width}px; margin: 1rem;">
    <Slider labelText="Volume" value={40} />
  </div>
  <div data-testid="range-{width}" style="width: {width}px; margin: 1rem;">
    <RangeSlider labelText="Price" />
  </div>
{/each}
<div
  data-testid="range-resized"
  style="width: 330px; max-width: calc(100% - 2rem); margin: 1rem;"
>
  <RangeSlider labelText="Weight" {max} />
</div>
<button type="button" on:click={() => (max = 1_000_000)}>Longer label</button>
<!-- An invalid slider's number input is wider (it holds the icon). -->
<div data-testid="invalid-200" style="width: 200px; margin: 1rem;">
  <Slider labelText="Volume" value={40} invalid invalidText="Too loud" />
</div>
<!-- A slider in a container sized to its content. -->
<div data-testid="content-sized" style="display: inline-block; margin: 1rem;">
  <Slider labelText="Volume" value={40} />
</div>
<div data-testid="full-600" style="width: 600px; margin: 1rem;">
  <Slider fullWidth labelText="Volume" value={40} />
</div>
