import type { Locator } from "statius/test";

type Measured = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The window's size. */
  width: number;
  height: number;
  /** The popover's placement class. */
  placement: string;
  portalled: boolean;
  /** Corners of the surface that something else covers. */
  covered: number;
  /** The caret's center minus the anchor's center, along the anchor's edge. */
  caretOffset: number;
  /** Half the anchor's length along that edge. */
  anchorHalf: number;
};

/** Measures the popover `button` opens, and throws while there is none. */
export const measurePopover = (button: Locator): Promise<Measured> =>
  button.evaluate((anchorEl) => {
    const id = anchorEl.getAttribute("aria-controls");
    const el = id
      ? document.getElementById(id)
      : [...document.querySelectorAll(".bx--popover--open")].at(-1);
    const contents = el?.querySelector(".bx--popover-contents");
    if (!el || !contents) throw new Error("no open popover");
    const r = contents.getBoundingClientRect();
    const anchor = anchorEl.getBoundingClientRect();
    const placement = [...el.classList]
      .filter((name) =>
        ["top", "bottom", "left", "right"].some((side) =>
          name.startsWith(`bx--popover--${side}`),
        ),
      )
      .join(" ");
    // The caret's center: its box, then its own translation.
    const caret = getComputedStyle(contents, "::after");
    const shift = new DOMMatrix(caret.transform);
    const x =
      r.left +
      contents.clientLeft +
      Number.parseFloat(caret.left) +
      Number.parseFloat(caret.marginLeft) +
      shift.e +
      Number.parseFloat(caret.width) / 2;
    const y =
      r.top +
      contents.clientTop +
      Number.parseFloat(caret.top) +
      shift.f +
      Number.parseFloat(caret.height) / 2;
    const across =
      placement.includes("--top") || placement.includes("--bottom");
    const corners = [
      [r.left + 4, r.top + 4],
      [r.right - 4, r.top + 4],
      [r.left + 4, r.bottom - 4],
      [r.right - 4, r.bottom - 4],
    ];
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
      placement,
      portalled: el.classList.contains("bx--popover--portal"),
      covered: corners.filter(
        ([x, y]) => !el.contains(document.elementFromPoint(x, y)),
      ).length,
      caretOffset: across
        ? x - (anchor.left + anchor.width / 2)
        : y - (anchor.top + anchor.height / 2),
      anchorHalf: (across ? anchor.width : anchor.height) / 2,
    };
  });
