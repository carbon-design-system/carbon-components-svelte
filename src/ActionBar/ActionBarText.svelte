<script>
  /**
   * Text between the buttons, such as a title, a path or a count. It is not a
   * tab stop, and never collapses into the "More" menu. In a bar with no room
   * left for it, it ends in an ellipsis, and then goes. Put the words that
   * matter most in a `<strong>`.
   *
   * @restProps {div}
   * @slot {{}}
   */

  /**
   * Set to `true` so the text takes the room that is left, and ends in an
   * ellipsis when that is too little. To cut a path at its start instead, put
   * it in a `Truncate` with `clamp="front"`.
   */
  export let grow = false;

  /**
   * Specify the least width of a text that grows, or its least height in a
   * vertical bar, as a CSS length.
   */
  export let minWidth = "6rem";

  /** Specify the id of the text. */
  export let id = useId("action-bar-text");

  /**
   * Obtain a reference to the text element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import { useId } from "../utils/id-scope.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const bar = getContext("carbon:ActionBar");
  const group = getContext("carbon:ActionBarGroup");
  const hidden = bar?.hidden ?? readable(new Set());

  $: bar?.update(id, { grow, minWidth });

  onMount(() =>
    bar?.register({
      id,
      kind: "text",
      node: ref ?? undefined,
      groupId: group?.id,
      priority: 0,
      pinned: true,
      focusable: false,
      managed: false,
      grow,
    }),
  );
</script>

<div
  bind:this={ref}
  {id}
  {...$$restProps}
  class:bx--action-bar__text={true}
  class:bx--action-bar__text--grow={grow}
  class:bx--action-bar__text--collapsed={$hidden.has(id)}
  style:--ccs-action-bar-min={grow ? minWidth : undefined}
  use:titleWhenTruncated={{ measure: ".bx--text-truncate--front" }}
>
  <div dir="auto" class:bx--action-bar__words={true} use:titleWhenTruncated>
    <slot />
  </div>
</div>
