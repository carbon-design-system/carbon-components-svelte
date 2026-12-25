<script>
  /**
   * @restProps {span}
   */

  /**
   * Specify the value before the change.
   * @type {string | number}
   */
  export let from = "";

  /**
   * Specify the value after the change.
   * @type {string | number}
   */
  export let to = "";

  /** Specify the word screen readers read before the first value. */
  export let fromText = "From";

  /** Specify the word screen readers read between the values. */
  export let toText = "to";

  import BuiltinArrowRight from "../icons/ArrowRight.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { ArrowRight = BuiltinArrowRight } = getIconContext();
</script>

<span class:bx--value-change={true} {...$$restProps}>
  <span class:bx--value-change__from={true}>
    <span class:bx--visually-hidden={true}>{fromText}</span>
    <bdi>{from}</bdi>
  </span>
  <ArrowRight class="bx--value-change__arrow" />
  <span class:bx--value-change__to={true}>
    <span class:bx--visually-hidden={true}>{toText}</span>
    <bdi>{to}</bdi>
  </span>
</span>
