// @ts-check

import {
  COPY_FEEDBACK_TIMEOUT_MS,
  createCopyFeedbackState,
} from "../utils/copy-feedback.js";
import { copyText } from "../utils/copy-text.js";

/**
 * Svelte action: copies `text` (or the result of `getText`) to the
 * clipboard when the node is clicked and reflects the state on the node.
 *
 * @param {HTMLElement} node
 * @param {import("./copy.js").CopyActionParams} [params]
 * @returns {{ update: (params?: import("./copy.js").CopyActionParams) => void, destroy: () => void }}
 */
export function copy(node, params = {}) {
  let current = params;
  /** @type {import("./copy.js").CopyActionState} */
  let prevState = "idle";

  const copyFeedback = createCopyFeedbackState(sync);

  function readState() {
    if (copyFeedback.copyPending) return "pending";
    if (!copyFeedback.feedbackOpen) return "idle";
    return copyFeedback.isError ? "error" : "copied";
  }

  function sync() {
    const state = readState();
    if (state === prevState) return;
    prevState = state;

    if (state === "idle") {
      node.removeAttribute("data-copy-state");
    } else {
      node.setAttribute("data-copy-state", state);
    }

    if (state === "pending") {
      node.setAttribute("aria-busy", "true");
    } else {
      node.removeAttribute("aria-busy");
    }

    current.onStateChange?.(state);
  }

  async function handleClick() {
    const { enabled = true, text, getText, copy: write = copyText } = current;
    if (!enabled || (text === undefined && !getText)) return;

    /** @type {string | undefined} */
    let copiedText;

    try {
      await copyFeedback.onClick(async () => {
        const value = getText ? await getText() : (text ?? "");
        await write(value);
        copiedText = value;
      }, current.feedbackTimeout ?? COPY_FEEDBACK_TIMEOUT_MS);
    } catch (error) {
      current.onError?.(error);
      return;
    }

    // Unset when the click was ignored: a copy or its feedback was under way.
    if (copiedText !== undefined) current.onCopy?.(copiedText);
  }

  node.addEventListener("click", handleClick);

  return {
    update(next = {}) {
      current = next;
      if (next.enabled === false && prevState !== "idle") {
        copyFeedback.dismiss();
      }
    },
    destroy() {
      node.removeEventListener("click", handleClick);
      copyFeedback.cleanup();
    },
  };
}
