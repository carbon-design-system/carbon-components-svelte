// @ts-check

/**
 * With both sides beside each other, keep a selection to the side it starts
 * on: `data-side` on the code says which, for the styles. A selection that
 * starts elsewhere, such as "Select all", takes the lines as in one column.
 * @param {HTMLElement} node
 */
export function selectSide(node) {
  function clear() {
    node.removeAttribute("data-side");
    document.removeEventListener("selectionchange", handleSelectionChange);
  }

  function handleSelectionChange() {
    const anchor = document.getSelection()?.anchorNode;
    if (anchor && !node.contains(anchor)) clear();
  }

  /** @param {PointerEvent} event */
  function handlePointerdown({ target, button, shiftKey, clientX }) {
    if (button !== 0 || (shiftKey && node.dataset.side)) return;
    const group =
      target instanceof Element && target.closest(".bx--diff-viewer__group");
    if (!group || getComputedStyle(group).display !== "grid") {
      clear();
      return;
    }
    const { left, width } = group.getBoundingClientRect();
    const side = clientX < left + width / 2 ? "old" : "new";
    if (side === node.dataset.side) return;
    // Its range covers the other side too, where a press would drag it.
    document.getSelection()?.removeAllRanges();
    node.dataset.side = side;
    document.addEventListener("selectionchange", handleSelectionChange);
  }

  node.addEventListener("pointerdown", handlePointerdown);
  return {
    destroy() {
      clear();
      node.removeEventListener("pointerdown", handlePointerdown);
    },
  };
}
