<script lang="ts">
  import { ComboBox } from "carbon-components-svelte";
  import { label } from "./measured-label";

  // Above the default virtualization threshold both unfiltered and filtered by
  // either tag, so the menu is windowed on both sides of a keystroke and every
  // offset has to come from somewhere.
  const items = Array.from({ length: 300 }, (_, i) => ({
    id: i,
    // The tag is what the tests filter on; half the list matches each one.
    text: label(`${(i + 1) % 2 === 0 ? "Even" : "Odd"} item ${i + 1}`, i),
  }));

  let selectedId: number | undefined;
  let value = "";

  // `?optimizeFastScroll` runs the same suite with the option on.
  const optimizeFastScroll = new URLSearchParams(location.search).has(
    "optimizeFastScroll",
  );
</script>

<!-- `wrapOptions` is the whole of the opt-in: wrapping is what leaves the
     options unequal in height, and what puts the windowed filtered list onto
     measured offsets. There is no second switch, and the stylesheet it brings
     releases the fixed option height without the fixture overriding anything. -->
<div class="field">
  <ComboBox
    labelText="Items"
    placeholder="Filter…"
    {items}
    bind:selectedId
    bind:value
    portalMenu={false}
    shouldFilterItem={(item, value) =>
      item.text.toLowerCase().includes(value.toLowerCase())}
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
