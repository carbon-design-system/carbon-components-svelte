<script>
  import { Slider } from "carbon-components-svelte";

  let power = { engines: 24, labs: 6 };
</script>

<Slider labelText="Engines" max={30} bind:value={power.engines} />
<Slider labelText="Labs" max={30} bind:value={power.labs} />
