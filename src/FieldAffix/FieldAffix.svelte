<script>
  /**
   * Internal. The `prefix` or `suffix` of a field. It lies over the input,
   * which stays the frame, and reports its width so the field can move the
   * value clear of it.
   */

  /**
   * Set the id the input's `aria-describedby` points at.
   * @type {string}
   */
  export let id;

  /**
   * Specify the text.
   * @type {string}
   */
  export let text;

  /** Set to `true` to place the text after the value */
  export let end = false;

  /** Set to `true` when the field is disabled */
  export let disabled = false;

  /**
   * Receives the measured width, as a CSS length.
   * @type {(width: string) => void}
   */
  export let onMeasure;

  import { onMount } from "svelte";
  import { observeResize } from "../utils/shared-observer.js";

  /** @type {null | HTMLElement} */
  let ref = null;

  onMount(() =>
    observeResize(/** @type {HTMLElement} */ (ref), (entry) =>
      onMeasure(`${entry.contentRect.width}px`),
    ),
  );
</script>

<span
  bind:this={ref}
  {id}
  class:bx--field-affix={true}
  class:bx--field-affix--start={!end}
  class:bx--field-affix--end={end}
  class:bx--field-affix--disabled={disabled}
>
  {text}
</span>
