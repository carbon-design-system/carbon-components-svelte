// @ts-check
import { observeIntersection, observeResize } from "./shared-observer.js";
import { joinStack, stickyContainer } from "./sticky-stack.js";

/** @type {boolean | undefined} */
let oneAxisScroll;

/**
 * Whether a box can scroll sideways only. Without that, `overflow: auto clip`
 * computes to `auto hidden`, and a sticky element inside sticks to the box.
 */
function hasOneAxisScroll() {
  if (oneAxisScroll === undefined) {
    const probe = document.createElement("div");
    probe.style.overflow = "auto clip";
    document.body.append(probe);
    oneAxisScroll = getComputedStyle(probe).overflowY === "clip";
    probe.remove();
  }
  return oneAxisScroll;
}

/**
 * Svelte action for the element around a `table`: stick the table's header
 * to whatever scrolls the page, below the UI Shell `Header` and the sticky
 * bars above it.
 *
 * @param {HTMLElement} content
 * @param {import("./page-table-head.js").PageTableHeadOptions} options
 * @returns {{ update: (options: import("./page-table-head.js").PageTableHeadOptions) => void, destroy: () => void }}
 */
export function pageTableHead(content, options) {
  let { enabled, onChange } = options;
  let fits = false;
  let stuck = false;
  /** @type {HTMLTableSectionElement | null} */
  let head = null;
  /** @type {HTMLDivElement | null} */
  let sentinel = null;
  let headVisible = false;
  let sentinelVisible = true;
  /** @type {Array<() => void>} */
  let stopHead = [];
  /** @type {Array<() => void>} */
  let stopResize = [];

  function report() {
    onChange({ fits, sticks: head !== null, stuck });
  }

  function reportStuck() {
    const next = headVisible && !sentinelVisible;
    if (next === stuck) return;
    stuck = next;
    report();
  }

  function release() {
    for (const stop of stopHead) stop();
    stopHead = [];
    sentinel?.remove();
    sentinel = null;
    head?.style.removeProperty("top");
    head = null;
    stuck = false;
    headVisible = false;
    sentinelVisible = true;
  }

  /** @param {HTMLTableSectionElement} next */
  function stick(next) {
    head = next;
    // Marks where the header sits in the flow, less the offset it sticks at.
    const mark = document.createElement("div");
    mark.setAttribute("aria-hidden", "true");
    mark.style.cssText =
      "position:relative;height:0;visibility:hidden;pointer-events:none";
    content.before(mark);
    sentinel = mark;
    const stack = joinStack(
      next,
      true,
      (top, inset) => {
        next.style.top = `${top}px`;
        mark.style.top = `${-inset}px`;
      },
      { within: content, covers: false },
    );
    stopHead = [
      stack.leave,
      observeIntersection(next, (entry) => {
        headVisible = entry.isIntersecting;
        reportStuck();
      }),
      observeIntersection(mark, (entry) => {
        sentinelVisible = entry.isIntersecting;
        reportStuck();
      }),
    ];
  }

  function measure() {
    const table = content.querySelector("table");
    if (!table) return;
    // 1px absorbs sub-pixel sizes.
    const nextFits = table.offsetWidth - content.clientWidth <= 1;
    const nextHead = nextFits || hasOneAxisScroll() ? table.tHead : null;
    if (nextFits === fits && nextHead === head) return;
    fits = nextFits;
    if (nextHead !== head) {
      release();
      if (nextHead) stick(nextHead);
    }
    report();
  }

  /**
   * A browser counts a control under the header as in view, so scroll its
   * cell clear of it.
   * @param {FocusEvent} event
   */
  function clearHead(event) {
    const cell =
      event.target instanceof Element && event.target.closest("tbody td");
    // A press moves focus before it clicks. Scrolling then would slide the
    // control out from under the pointer.
    if (!head || !cell || content.matches(":active")) return;
    const covered =
      head.getBoundingClientRect().bottom - cell.getBoundingClientRect().top;
    if (covered > 0) stickyContainer(content).scrollTop -= covered;
  }

  function attach() {
    if (!enabled) return;
    const table = content.querySelector("table");
    stopResize = [
      observeResize(content, measure),
      table ? observeResize(table, measure) : () => {},
    ];
    content.addEventListener("focusin", clearHead);
  }

  function detach() {
    for (const stop of stopResize) stop();
    stopResize = [];
    content.removeEventListener("focusin", clearHead);
    release();
    fits = false;
  }

  attach();

  return {
    update(next) {
      onChange = next.onChange;
      if (next.enabled === enabled) return;
      enabled = next.enabled;
      detach();
      attach();
      report();
    },
    destroy: detach,
  };
}
