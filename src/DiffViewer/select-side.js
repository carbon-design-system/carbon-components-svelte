// @ts-check
import { textOfSelection } from "./diff-window.js";

/**
 * @param {ClipboardEvent} event
 * @param {string} text
 */
function writeCopy(event, text) {
  const pre = document.createElement("pre");
  pre.textContent = text;
  event.clipboardData?.setData("text/plain", text);
  event.clipboardData?.setData("text/html", pre.outerHTML);
  event.preventDefault();
}

/**
 * Keep a selection of code to where it starts: `data-side` says, for the
 * styles, which side that is, or "both" in one column. Details are left out.
 * A selection that starts elsewhere, such as "Select all", takes the lines as
 * in one column.
 * @type {typeof import("./select-side.js").selectSide}
 */
export function selectSide(node, lines) {
  let allLines = lines;

  /** @param {EventTarget | Node | null} [target] */
  const isInDetails = (target) => {
    const el = target instanceof Text ? target.parentElement : target;
    return el instanceof Element && !!el.closest(".bx--diff-viewer__details");
  };

  function clear() {
    node.removeAttribute("data-side");
    document.removeEventListener("selectionchange", handleSelectionChange);
  }

  function handleSelectionChange() {
    const anchor = document.getSelection()?.anchorNode;
    if (anchor && (!node.contains(anchor) || isInDetails(anchor))) clear();
  }

  /** @param {PointerEvent} event */
  function handlePointerdown({ target, button, shiftKey, clientX }) {
    if (button !== 0) return;
    const group =
      target instanceof Element &&
      !target.closest("button") &&
      !isInDetails(target) &&
      target.closest(".bx--diff-viewer__group");
    if (!group) {
      // Its range covers the details too, where a press would drag it.
      if (node.dataset.side && !shiftKey && isInDetails(target)) {
        document.getSelection()?.removeAllRanges();
      }
      clear();
      return;
    }
    if (shiftKey && node.dataset.side) return;
    const isSplit = getComputedStyle(group).display === "grid";
    const { left, width } = group.getBoundingClientRect();
    let side = "both";
    if (isSplit) side = clientX < left + width / 2 ? "old" : "new";
    if (side === node.dataset.side) return;
    // Its range covers the other side too, where a press would drag it.
    if (isSplit) document.getSelection()?.removeAllRanges();
    node.dataset.side = side;
    document.addEventListener("selectionchange", handleSelectionChange);
  }

  /**
   * Safari can't type where text can't be selected.
   * @param {FocusEvent} event
   */
  function handleFocusin({ target }) {
    if (isInDetails(target)) clear();
  }

  /**
   * Chrome copies an empty line for each paragraph of the details between, and
   * nothing for a line that isn't drawn.
   * @param {ClipboardEvent} event
   */
  function handleCopy(event) {
    const { side } = node.dataset;
    const selection = document.getSelection();
    if (!side || !selection?.rangeCount || !event.clipboardData) return;
    const range = selection.getRangeAt(0);
    const all = allLines?.();
    if (all) {
      writeCopy(event, textOfSelection(node, range, all, side));
      return;
    }
    const copy = range.cloneContents();
    if (!copy.querySelector(".bx--diff-viewer__details")) return;
    const lines = [...copy.querySelectorAll(".bx--code-line")].filter(
      ({ classList }) => {
        const isTwin = classList.contains("bx--diff-viewer__twin");
        if (side === "both") return !isTwin;
        const isOld = isTwin || classList.contains("bx--code-line--removed");
        return isOld === (side === "old");
      },
    );
    for (const line of lines) {
      line.querySelector(".bx--diff-viewer__change")?.remove();
    }
    writeCopy(event, lines.map((line) => line.textContent).join("\n"));
  }

  node.addEventListener("pointerdown", handlePointerdown);
  node.addEventListener("focusin", handleFocusin);
  node.addEventListener("copy", handleCopy);
  return {
    update(next) {
      allLines = next;
    },
    destroy() {
      clear();
      node.removeEventListener("pointerdown", handlePointerdown);
      node.removeEventListener("focusin", handleFocusin);
      node.removeEventListener("copy", handleCopy);
    },
  };
}
