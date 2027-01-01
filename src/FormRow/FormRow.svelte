<script context="module">
  /** @param {number | string} width */
  function toTrack(width) {
    return typeof width === "number" ? `minmax(0, ${width}fr)` : width;
  }
</script>

<script>
  /**
   * @restProps {div}
   * @slot {{}} - The fields, one for each column.
   */

  /**
   * Specify the columns: how many of one width, or the width of each one. A
   * number in the list is a share of the row, and a string any CSS width, such
   * as `[2, 1, "8rem"]`. By default, each field is a column. More fields than
   * columns go on to the next line. A row under 26rem wide has one column.
   * @type {number | ReadonlyArray<number | string> | undefined}
   */
  export let columns = undefined;

  import { getContext, onMount } from "svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import { messageSpace } from "../utils/message-space.js";

  const fluid = !!getContext(FORM_CONTEXT_KEY)?.isFluid;

  /** @type {null | HTMLDivElement} */
  let fieldsRef = null;
  // An error takes the helper text's place, so the line keeps its height.
  let keepsMessageLine = false;

  $: template =
    typeof columns === "number"
      ? `repeat(${columns}, minmax(0, 1fr))`
      : columns?.map(toTrack).join(" ");

  onMount(() => {
    keepsMessageLine = !!fieldsRef?.querySelector(".bx--form__helper-text");
  });
</script>

<div class:bx--form-row={true} {...$$restProps}>
  <div
    bind:this={fieldsRef}
    use:messageSpace
    class:bx--form-row__fields={true}
    class:bx--form-row__fields--lines={!fluid}
    class:bx--form-row__fields--fluid={fluid}
    class:bx--form-row__fields--with-columns={template !== undefined}
    class:bx--form-row__fields--with-helper={!fluid && keepsMessageLine}
    style:--ccs-form-row-columns={template}
  >
    <slot />
  </div>
</div>
