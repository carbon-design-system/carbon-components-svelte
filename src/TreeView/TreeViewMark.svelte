<script>
  /** A node's text with the part that was searched for marked. */

  /** @type {string} */
  export let text;

  /** @type {[start: number, end: number] | undefined} */
  export let range;

  /** Set to `true` for the match the reader is at. */
  export let current = false;

  import { onMount, tick } from "svelte";
  import { observeResize } from "../utils/shared-observer.js";
  import { isTruncated } from "../utils/truncation.js";

  /** Room for the ellipsis, in px. */
  const ELLIPSIS = 12;

  /** @type {null | HTMLSpanElement} */
  let ref = null;
  /** @type {null | HTMLSpanElement} */
  let leadRef = null;
  /** @type {null | HTMLElement} */
  let markRef = null;
  /** Whether the start of the text is cut, not its end. */
  let late = false;

  $: [start, end] = range ?? [0, 0];

  /** Cuts the start of a long text when its end has the match. */
  async function measure() {
    late = false;
    await tick();
    const box = ref?.parentElement;
    if (!box || !leadRef || !markRef) return;
    if (!current || start === 0 || !isTruncated(box)) return;
    const edge = box.getBoundingClientRect();
    const mark = markRef.getBoundingClientRect();
    late =
      leadRef.getBoundingClientRect().left < mark.left
        ? mark.right > edge.right - ELLIPSIS
        : mark.left < edge.left + ELLIPSIS;
  }

  onMount(() => {
    const box = ref?.parentElement;
    return box ? observeResize(box, measure) : undefined;
  });

  $: if (ref) measureAfter(current, text, start);

  /** @param {...unknown} _ What the size of the text depends on */
  function measureAfter(..._) {
    requestAnimationFrame(measure);
  }
</script>

<span
  bind:this={ref}
  class:bx--tree-node__match={true}
  class:bx--tree-node__match--current={current}
  class:bx--tree-node__match--late={late}
  ><span bind:this={leadRef} class:bx--tree-node__match-lead={true}
    >{text.slice(0, start)}</span
  ><mark bind:this={markRef}>{text.slice(start, end)}</mark>{text.slice(
    end,
  )}</span
>
