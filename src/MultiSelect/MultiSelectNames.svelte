<script>
  /**
   * Internal. The names of the selected items in the closed field: as many as
   * fit on the line, then "+N". Hidden from assistive tech, which reads them
   * from the field's description.
   */

  /** @type {ReadonlyArray<string>} */
  export let names = [];

  /** @type {string | undefined} */
  export let locale = undefined;

  /** Lies over the filter input, which shows nothing itself */
  export let overlay = false;

  /**
   * Whether a name is cut or left out
   * @bindable readonly
   */
  export let cut = false;

  import { onMount } from "svelte";
  import { createTextMeasure, onFontsLoaded } from "../utils/clamp-middle.js";
  import { hasRtlLetters } from "../utils/rtl-letters.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { countFittingNames } from "./fit-names.js";

  /** @type {null | HTMLSpanElement} */
  let ref = null;
  let room = 0;
  /** @type {null | ((text: string) => number)} */
  let measure = null;

  function readFont() {
    if (ref) measure = createTextMeasure(ref);
  }

  onMount(() => {
    if (!ref) return;
    const stopResize = observeResize(ref, ({ contentRect }) => {
      room = contentRect.width;
      readFont();
    });
    const stopFonts = onFontsLoaded(readFont);
    return () => {
      stopResize();
      stopFonts();
    };
  });

  $: fitting =
    measure && room > 0
      ? countFittingNames(names, room, measure, locale)
      : undefined;
  $: cut = fitting !== undefined && fitting < names.length;
  // The first name stays when it doesn't fit, cut by an ellipsis.
  $: shown = names
    .slice(0, Math.max(1, fitting ?? 1))
    .map((name, index) => ({ index, name }));
  $: hiddenCount = names.length - shown.length;
</script>

<span
  bind:this={ref}
  aria-hidden="true"
  class:bx--multi-select__names={true}
  class:bx--multi-select__names--overlay={overlay}
>
  <span
    class:bx--multi-select__names-text={true}
    class:bx--multi-select__names-text--cut={fitting === 0}
    >{#each shown as { index, name } (index)}{index > 0 ? ", " : ""}<bdi
        class:bx--multi-select__name--rtl={hasRtlLetters(name)}>{name}</bdi
      >{/each}</span
  >
  {#if hiddenCount > 0}
    <span class:bx--multi-select__names-more={true}
      >+{hiddenCount.toLocaleString(locale)}</span
    >
  {/if}
</span>
