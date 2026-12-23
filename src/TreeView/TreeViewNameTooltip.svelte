<script>
  /**
   * Shows the full name of a row whose name is cut off, on hover, keyboard
   * focus and tap. One tooltip serves the whole tree, so a tree of 10,000
   * rows adds no listeners per row.
   */

  /**
   * The element with `role="tree"`.
   * @type {null | HTMLElement}
   */
  export let tree = null;

  import { onMount } from "svelte";
  import PortalTooltip from "../Portal/PortalTooltip.svelte";
  import { isPointerFocus } from "../utils/focus.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { resolveLayoutDirection } from "../utils/layout-direction.js";
  import { noop } from "../utils/noop.js";
  import { getTooltipGroup } from "../utils/tooltip-group.js";
  import { createTooltipHandoff } from "../utils/tooltip-handoff.js";
  import { isTruncated } from "../utils/truncation.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";

  /** Room beside the tree for a tooltip of the largest width, 13rem. */
  const SIDE_ROOM_PX = 240;

  const handoff = createTooltipHandoff({ group: getTooltipGroup() });
  const { hidden } = handoff;

  /** @type {null | HTMLElement} */
  let anchor = null;
  let text = "";
  /** @type {"left" | "right" | "top"} */
  let direction = "right";
  /** @type {null | HTMLElement} */
  let hoveredLabel = null;
  /** @type {null | HTMLElement} */
  let focusedLabel = null;
  let stopListening = noop;
  let stopEscape = noop;

  /**
   * @param {null | HTMLElement} label
   * @returns {string} The name on a label, or `""` when it fits.
   */
  function cutName(label) {
    const name = label?.querySelector(".bx--tree-node__label__text");
    if (!(name instanceof HTMLElement)) return "";
    // The current match of a search can cut the start of its name.
    const isCut =
      isTruncated(name) || name.querySelector(".bx--tree-node__match--late");
    if (!isCut) return "";
    return name.textContent?.trim() ?? "";
  }

  /** @param {HTMLElement} label */
  function show(label) {
    if (!tree?.contains(label)) return;
    // Beside the tree it covers no row.
    const { left, right } = tree.getBoundingClientRect();
    const rtl = resolveLayoutDirection(undefined, tree) === "rtl";
    const room = rtl ? left : document.documentElement.clientWidth - right;
    direction = room < SIDE_ROOM_PX ? "top" : rtl ? "left" : "right";
    text = cutName(label);
    anchor = label;
  }

  function hide() {
    handoff.cancel();
    handoff.release();
    anchor = null;
  }

  /** The pointer left: go back to the name of the row with focus. */
  function leave() {
    if (focusedLabel && cutName(focusedLabel)) show(focusedLabel);
    else hide();
  }

  /** @param {MouseEvent} event */
  function handleMouseover(event) {
    const label =
      event.target instanceof Element
        ? event.target.closest(".bx--tree-node__label")
        : null;
    if (!(label instanceof HTMLElement) || label === hoveredLabel) return;
    hoveredLabel = label;
    if (!cutName(label)) handoff.scheduleLeave(leave);
    else if (anchor) {
      handoff.cancel();
      show(label);
    } else handoff.scheduleEnter(() => show(label));
  }

  function handleMouseleave() {
    hoveredLabel = null;
    handoff.scheduleLeave(leave);
  }

  /** @param {FocusEvent} event */
  function handleFocusin(event) {
    const row = event.target;
    if (!(row instanceof HTMLElement) || isPointerFocus(row)) return;
    const label = row.querySelector(":scope > .bx--tree-node__label");
    focusedLabel = label instanceof HTMLElement ? label : null;
    if (focusedLabel && cutName(focusedLabel) && handoff.claimFocus(row)) {
      handoff.cancel();
      show(focusedLabel);
    } else if (anchor) hide();
  }

  function handleFocusout() {
    focusedLabel = null;
    if (!hoveredLabel) hide();
  }

  // Arrow keys in a virtualized tree scroll it, so the name of the row with
  // focus stays.
  function handleScroll() {
    if (anchor && anchor !== focusedLabel) hide();
  }

  /** @param {Event} event */
  function handleWindowKeydown(event) {
    if (!(event instanceof KeyboardEvent)) return;
    if (event.key !== "Escape" || isImeComposition(event)) return;
    event.stopPropagation();
    event.preventDefault();
    handoff.dismiss();
    handoff.cancel();
    anchor = null;
  }

  /** @param {null | HTMLElement} node */
  function listen(node) {
    stopListening();
    stopListening = noop;
    if (!node) return;
    node.addEventListener("mouseover", handleMouseover);
    node.addEventListener("mouseleave", handleMouseleave);
    node.addEventListener("focusin", handleFocusin);
    node.addEventListener("focusout", handleFocusout);
    node.addEventListener("scroll", handleScroll, { passive: true });
    stopListening = () => {
      node.removeEventListener("mouseover", handleMouseover);
      node.removeEventListener("mouseleave", handleMouseleave);
      node.removeEventListener("focusin", handleFocusin);
      node.removeEventListener("focusout", handleFocusout);
      node.removeEventListener("scroll", handleScroll);
    };
  }

  // In the capture phase, before an ancestor such as a Modal sees the key.
  /** @param {boolean} open */
  function listenForEscape(open) {
    stopEscape();
    stopEscape = open
      ? addPooledListener("keydown", handleWindowKeydown, true)
      : noop;
  }

  $: listen(tree);
  $: open = anchor !== null;
  $: listenForEscape(open);
  $: if ($hidden) anchor = null;

  onMount(() => () => {
    stopListening();
    stopEscape();
    hide();
  });
</script>

<PortalTooltip
  {anchor}
  {direction}
  {open}
  tooltipType="definition"
  horizontalGapLeft={4}
  horizontalGapRight={4}
  on:mouseenter={handoff.cancel}
  on:mouseleave={handleMouseleave}
  on:cover={hide}
>
  <bdi>{text}</bdi>
</PortalTooltip>
