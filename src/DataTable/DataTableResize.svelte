<script>
  /**
   * Moves the handles in the header of a `DataTable`. It loads once a column
   * can be resized, and serves every handle.
   * @event {{ key: string; width: number; widths: Record<string, number> }} resize
   */

  /**
   * The element around the table, which the pointer is captured to.
   * @type {HTMLElement | null}
   */
  export let root = null;

  /** The table's id. A header's id is this one and its key. */
  export let id = "";

  /** @type {ReadonlyArray<{ key: string; minWidth?: string | null; maxWidth?: string | number }>} */
  export let headers;

  /** How many columns come before them. */
  export let leadingColumns = 0;

  /**
   * The widths of the columns while one is dragged.
   * @bindable readonly
   * @type {Record<string, number> | null}
   */
  export let live = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { idToken } from "../utils/id-token.js";
  import {
    getLayoutDirection,
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pointerDrag } from "../utils/pointer-drag.js";
  import { columnBounds } from "./column-widths.js";

  const HANDLE = ".bx--table-resize__handle";
  const STEP = 10;
  const LARGE_STEP = 40;

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  /** @typedef {{ handle: Element; key: string; min: number; max: number; widths: Record<string, number> }} Column */

  /** @type {(Column & { x: number; sign: number }) | null} */
  let drag = null;

  function tableHead() {
    return root?.querySelector("table")?.tHead;
  }

  /**
   * The handle at `target`, unless it's one of a table inside a row.
   * @param {EventTarget | null} target
   */
  function handleAt(target) {
    const handle = target instanceof Element ? target.closest(HANDLE) : null;
    return handle && tableHead()?.contains(handle) ? handle : null;
  }

  function isRtl() {
    return resolveLayoutDirection($layoutDirection, root) === "rtl";
  }

  /**
   * The width that each column has now. Two decimals, since whole pixels
   * would move every column a little as the first one is resized.
   */
  function measure() {
    const boxes = [
      ...(tableHead()?.querySelectorAll("th:not([scope=colgroup])") ?? []),
    ]
      .map((th) => th.getBoundingClientRect())
      // With column groups, the header's second row has some of the columns.
      .sort((a, b) => (isRtl() ? b.right - a.right : a.left - b.left))
      .slice(leadingColumns);
    /** @type {Record<string, number>} */
    const widths = {};
    headers.forEach(({ key }, index) => {
      widths[key] = Math.round((boxes[index]?.width ?? 0) * 100) / 100;
    });
    return widths;
  }

  /** @param {Element} handle */
  function headerOf(handle) {
    const headerId = handle.closest("th")?.id;
    return headers.find(({ key }) => `${id}-${idToken(key)}` === headerId);
  }

  /**
   * @param {Element} handle
   * @returns {Column | null}
   */
  function columnOf(handle) {
    const header = headerOf(handle);
    if (!header) return null;
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    return {
      handle,
      key: header.key,
      ...columnBounds(header, rem || undefined),
      widths: measure(),
    };
  }

  /**
   * @param {Column} column
   * @param {number} width
   */
  function widthsWith({ key, min, max, widths }, width) {
    const fits = Math.min(Math.max(Math.round(width), min), max);
    return { ...widths, [key]: fits };
  }

  /**
   * @param {Column} column
   * @param {Record<string, number>} widths
   */
  function commit({ key, widths: before }, widths) {
    if (Math.round(before[key]) === widths[key]) return;
    dispatch("resize", { key, width: widths[key], widths });
  }

  function endDrag() {
    drag?.handle.removeAttribute("data-dragging");
    root?.classList.remove("bx--table-resize--dragging");
    drag = null;
    live = null;
  }

  /** @type {import("../utils/pointer-drag.js").PointerDragOptions} */
  const dragOptions = {
    onStart(event) {
      const handle = handleAt(event.target);
      const column = handle && columnOf(handle);
      if (!column) return false;
      drag = { ...column, x: event.clientX, sign: isRtl() ? -1 : 1 };
      handle.setAttribute("data-dragging", "");
      root?.classList.add("bx--table-resize--dragging");
      return true;
    },
    onMove(event) {
      if (!drag) return;
      const by = drag.sign * (event.clientX - drag.x);
      live = widthsWith(drag, drag.widths[drag.key] + by);
    },
    onEnd() {
      const column = drag;
      const widths = live;
      endDrag();
      if (column && widths) commit(column, widths);
    },
  };

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    const handle = handleAt(event.target);
    if (!handle || hasModifierKey(event)) return;
    if (event.key === "Escape") {
      if (!drag) return;
      // Only the drag ends, not the dialog it's in.
      event.preventDefault();
      event.stopPropagation();
      endDrag();
      return;
    }
    const key = inlineKey(event.key, $layoutDirection, handle);
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    const column = columnOf(handle);
    if (!column) return;
    event.preventDefault();
    const step = event.shiftKey ? LARGE_STEP : STEP;
    const now = column.widths[column.key];
    const next = {
      ArrowLeft: now - step,
      ArrowRight: now + step,
      Home: column.min,
      End: column.max,
    }[key];
    commit(column, widthsWith(column, next ?? now));
  }

  /** Until the first change, only the browser knows a column's width. */
  function setValues() {
    const widths = measure();
    for (const handle of tableHead()?.querySelectorAll(HANDLE) ?? []) {
      const width = widths[headerOf(handle)?.key ?? ""];
      if (width === undefined) continue;
      handle.setAttribute("aria-valuenow", String(Math.round(width)));
    }
  }

  /** @param {FocusEvent} event */
  function handleFocusin(event) {
    if (handleAt(event.target)) setValues();
  }

  /** @type {(() => void) | null} */
  let disconnect = null;
  /** @type {HTMLElement | null} */
  let connected = null;

  /** @param {HTMLElement | null} element */
  function connect(element) {
    if (element === connected) return;
    disconnect?.();
    disconnect = null;
    connected = element;
    if (!element) return;
    const action = pointerDrag(element, dragOptions);
    element.addEventListener("keydown", handleKeydown);
    element.addEventListener("focusin", handleFocusin);
    disconnect = () => {
      action.destroy();
      element.removeEventListener("keydown", handleKeydown);
      element.removeEventListener("focusin", handleFocusin);
    };
  }

  // In Svelte 3 the element is bound after this mounts.
  $: connect(root);

  /** @param {unknown[]} _changed */
  async function updateValues(..._changed) {
    await tick();
    if (connected) setValues();
  }

  $: updateValues(root, headers);

  onMount(() => () => {
    disconnect?.();
    connected = null;
  });
</script>
