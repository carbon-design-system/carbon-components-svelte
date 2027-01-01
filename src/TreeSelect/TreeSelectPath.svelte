<script>
  /**
   * Internal. The names from the top of the tree to the selected node, in the
   * closed field. Whole names go from the start until the rest fits. Hidden
   * from assistive tech, which gets the whole path.
   */

  /** @type {ReadonlyArray<string>} */
  export let names = [];

  /** Lies over the search input, which holds the last name only */
  export let overlay = false;

  /** In a field as wide as its text, take the width of the whole path */
  export let fitsText = false;

  import { onMount } from "svelte";
  import { createTextMeasure, onFontsLoaded } from "../utils/clamp-middle.js";
  import { hasRtlLetters } from "../utils/rtl-letters.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { CUT, firstFittingName, SEPARATOR } from "./fit-path.js";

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

  $: first = measure && room > 0 ? firstFittingName(names, room, measure) : 0;
  $: last = names[names.length - 1] ?? "";
  $: above = names
    .slice(first, -1)
    .map((name, index) => ({ key: first + index, name }));
</script>

<span
  bind:this={ref}
  aria-hidden="true"
  class:bx--multi-select__names={true}
  class:bx--multi-select__names--overlay={overlay}
  class:bx--tree-select__path={true}
  class:bx--tree-select__path--overlay={overlay}
  class:bx--tree-select__path--fits-text={fitsText}
>
  {#if fitsText}
    <span class:bx--tree-select__path-width={true}>{names.join(SEPARATOR)}</span
    >
  {/if}
  <span
    class:bx--multi-select__names-text={true}
    class:bx--multi-select__names-text--cut={first === names.length - 1}
    ><span class:bx--tree-select__path-above={true}
      >{#if first > 0}{CUT}{SEPARATOR}{/if}{#each above as { key, name } (key)}<bdi
          class:bx--multi-select__name--rtl={hasRtlLetters(name)}>{name}</bdi
        >{SEPARATOR}{/each}</span
    ><bdi class:bx--multi-select__name--rtl={hasRtlLetters(last)}>{last}</bdi
    ></span
  >
</span>
