<script lang="ts">
  import { Dropdown } from "carbon-components-svelte";
  import { label } from "./measured-label";

  const params = new URLSearchParams(location.search);

  // Above the default virtualization threshold, so the menu is windowed and
  // every offset has to come from somewhere. With `?long`, only every ninth
  // option wraps, so the average height grows as one comes into view.
  const isLong = params.has("long");
  const items = Array.from({ length: isLong ? 3000 : 300 }, (_, i) => ({
    id: i,
    text: label(`Item ${i + 1}`, isLong ? (i % 9 === 0 ? 2 : 0) : i),
  }));

  let selectedId: number | undefined;

  // `?optimizeFastScroll` runs the same suite with the option on.
  const optimizeFastScroll = params.has("optimizeFastScroll");
</script>

<!-- `wrapOptions` is the whole of the opt-in: wrapping is what leaves the
     options unequal in height, and what puts the windowed list onto measured
     offsets. There is no second switch, and the stylesheet it brings releases
     the fixed option height without the fixture overriding anything. -->
<div class="field">
  <Dropdown
    labelText="Items"
    {items}
    bind:selectedId
    portalMenu={false}
    wrapOptions
    virtualize={{ containerHeight: 300, optimizeFastScroll }}
  />
</div>

<style>
  /* Narrow enough that a label wraps at all, and fixed so the heights do not
     move with the viewport the test happens to run at. */
  .field {
    inline-size: 320px;
  }
</style>
