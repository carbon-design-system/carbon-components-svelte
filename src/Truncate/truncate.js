// @ts-check
import { clampMiddle } from "../utils/clamp-middle.js";

/**
 * Svelte action that truncates text on an element.
 * `lines` above 1 switches to multiline mode (end clamp only).
 * For `clamp: "front"`, wrap the content in `<bdi>` so a leading slash or a
 * trailing period stays in place.
 * `clamp: "middle"` takes plain text, and `clampFrom` says where the part
 * that matters begins.
 * @typedef {{ clamp?: "end" | "front" | "middle"; clampFrom?: number | string; lines?: number }} TruncateOptions
 * @param {HTMLElement} node
 * @param {TruncateOptions} [options]
 * @returns {{ update: (options?: TruncateOptions) => void; destroy: () => void }}
 * @example
 * <h1 use:truncate>...</h1>
 * <h1 use:truncate={{ clamp: "front" }}><bdi>...</bdi></h1>
 * <td use:truncate={{ clamp: "middle", clampFrom: "/" }}>...</td>
 * <p use:truncate={{ lines: 3 }}>...</p>
 */
export function truncate(node, options = {}) {
  const prefix = "bx--text-truncate--";
  const middle = clampMiddle(node, { enabled: false });

  /** @param {TruncateOptions} [options] */
  function update(options = {}) {
    const lines = options.lines ?? 1;
    const multiline = lines > 1;

    const classes = [...node.classList]
      .filter((name) => !name.startsWith(prefix))
      .join(" ");

    let suffix;

    if (multiline) {
      suffix = "multiline";
      node.style.setProperty("--ccs-truncate-lines", String(lines));
    } else {
      suffix = options.clamp === "front" ? "front" : "end";
      node.style.removeProperty("--ccs-truncate-lines");
    }

    node.className = `${classes} ${prefix}${suffix}`;
    middle.update({
      enabled: !multiline && options.clamp === "middle",
      from: options.clampFrom,
    });
  }

  update(options);

  return { update, destroy: middle.destroy };
}
