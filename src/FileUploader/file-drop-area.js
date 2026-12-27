// @ts-check
import { isEditableTarget } from "../utils/is-editable-target.js";
import { isModalDialog } from "../utils/modal-dialog.js";

// Drop targets that take files themselves.
const OWN_TARGETS = ".bx--file, .bx--file-field";

/**
 * Events an area had to cancel without taking their files, so that the
 * browser doesn't leave the page for a file that misses.
 * @type {WeakSet<Event>}
 */
const missed = new WeakSet();

/**
 * Whether files from outside the page are dragged. An image or a link of a
 * page also counts as a file in Chrome, but carries its HTML.
 * @type {typeof import("./file-drop-area.js").hasFiles}
 */
export function hasFiles(dataTransfer) {
  const types = Array.from(dataTransfer?.types ?? []);
  return types.includes("Files") && !types.includes("text/html");
}

/**
 * Whether `target` is in a modal dialog above `node`.
 * @param {HTMLElement} node
 * @param {Element} target
 */
function isBehindDialog(node, target) {
  /** @type {Element | null} */
  let element = target;
  while (element && !element.contains(node)) {
    if (element.matches(".bx--modal") || isModalDialog(element)) return true;
    element = element.parentElement;
  }
  return false;
}

/** @type {typeof import("./file-drop-area.js").fileDropArea} */
export function fileDropArea(node, options) {
  let { active, target, disabled, onHover, onDrop, onPaste } = options;
  let isOver = false;
  /** @type {EventTarget | null} */
  let entered = null;

  /** @param {Event} event */
  function takes(event) {
    if (disabled || (event.defaultPrevented && !missed.has(event))) {
      return false;
    }
    const element =
      event.target instanceof Element ? event.target : document.body;
    if (target !== "window" && !node.contains(element)) return false;
    const own = element.closest(OWN_TARGETS);
    if (own && !own.contains(node)) return false;
    return !isBehindDialog(node, element);
  }

  /**
   * A native file input takes a drop as the event's default action, so an
   * event over one outside the area must not be canceled.
   * @param {Event} event
   */
  function isOverInput({ target }) {
    return (
      target instanceof HTMLInputElement &&
      target.type === "file" &&
      !target.matches(":disabled") &&
      !node.contains(target)
    );
  }

  function leave() {
    if (isOver) onHover(null);
    isOver = false;
  }

  /** @param {DragEvent} event */
  function handleDragEnter(event) {
    entered = event.target;
    // A nested drop target may stop its own events, so none tells later.
    if (!takes(event)) leave();
  }

  /** @param {DragEvent} event */
  function handleDragLeave(event) {
    // Moving on to another element enters that one first.
    if (event.target === entered) leave();
  }

  /** @param {DragEvent} event */
  function handleDragOver(event) {
    const { dataTransfer } = event;
    if (!dataTransfer || !hasFiles(dataTransfer)) return;
    if (isOverInput(event)) return leave();
    const isTaken = takes(event);
    if (isTaken) {
      missed.delete(event);
      dataTransfer.dropEffect = "copy";
      if (!isOver) onHover(dataTransfer);
      isOver = true;
    } else {
      leave();
      if (event.defaultPrevented) return;
      missed.add(event);
      dataTransfer.dropEffect = "none";
    }
    event.preventDefault();
  }

  /** @param {DragEvent} event */
  function handleDrop(event) {
    if (!hasFiles(event.dataTransfer) || isOverInput(event)) return;
    if (takes(event)) {
      missed.delete(event);
      onDrop(event.dataTransfer);
    } else if (!event.defaultPrevented) {
      missed.add(event);
    }
    event.preventDefault();
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length === 0 || isEditableTarget(event.target)) return;
    if (!takes(event)) return;
    event.preventDefault();
    onPaste(files);
  }

  /** @type {AbortController | undefined} */
  let listeners;

  function sync() {
    if (disabled || !active) leave();
    if (!active) {
      listeners?.abort();
      listeners = undefined;
      return;
    }
    if (listeners) return;
    listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener("dragenter", handleDragEnter, { signal });
    window.addEventListener("dragleave", handleDragLeave, { signal });
    window.addEventListener("dragover", handleDragOver, { signal });
    window.addEventListener("drop", handleDrop, { signal });
    // In the capture phase, since the target that takes the files may stop it.
    window.addEventListener("drop", leave, { signal, capture: true });
    window.addEventListener("paste", handlePaste, { signal });
  }

  sync();

  return {
    update(next) {
      ({ active, target, disabled, onHover, onDrop, onPaste } = next);
      sync();
    },
    destroy() {
      listeners?.abort();
    },
  };
}
