<script>
  /**
   * Moves the handles in the header of a `DataTable`. It loads once a column
   * can be resized, and serves every handle.
   * @event {{ key: string | null; width: number | null; widths: Record<string, number> }} resize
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

  /**
   * The widths of the columns while one is dragged.
   * @bindable readonly
   * @type {Record<string, number> | null}
   */
  export let live = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { idToken } from "../utils/id-token.js";
  import {
    getLayoutDirection,
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { noop } from "../utils/noop.js";
  import { pointerDrag } from "../utils/pointer-drag.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { columnBounds, fittedWidth, shareRoom } from "./column-widths.js";

  const HANDLE = ".bx--table-resize__handle";
  const STEP = 10;
  const LARGE_STEP = 40;
  /** @type {Record<string, string>} */
  const OPPOSITE = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  /** @typedef {{ handle: Element; index: number; key: string; min: number; max: number; widths: Record<string, number> }} Column */

  /** @type {(Column & { x: number; sign: number }) | null} */
  let drag = null;

  /**
   * The handle under the last press. A captured pointer's double click has
   * `root` as its target.
   * @type {Element | null}
   */
  let pressed = null;

  /**
   * The names that don't fit on their two lines.
   * @type {Array<{ anchor: HTMLElement; text: string }>}
   */
  let cutNames = [];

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
   * Whether the handle is at the start of its column, which it is for one that
   * is pinned to the end: its other edge can't move.
   * @param {Element} handle
   */
  function isAtStart(handle) {
    return handle.matches(
      ".bx--data-table-pins--end .bx--table-column--pinned-end *",
    );
  }

  /**
   * How the width changes as the pointer moves to the right.
   * @param {Element} handle
   */
  function directionOf(handle) {
    return isRtl() === isAtStart(handle) ? 1 : -1;
  }

  /** @param {HTMLElement} cell - A header cell */
  function headerOf(cell) {
    return headers.find(({ key }) => headerId(key) === cell.dataset.header);
  }

  /**
   * The width that each column has now. Two decimals, since whole pixels
   * would move every column a little as the first one is resized.
   */
  function measure() {
    /** @type {Record<string, number>} */
    const widths = {};
    for (const cell of tableHead()?.querySelectorAll("th") ?? []) {
      const key = headerOf(cell)?.key;
      if (key === undefined) continue;
      const { width } = cell.getBoundingClientRect();
      widths[key] = Math.round(width * 100) / 100;
    }
    return widths;
  }

  /** @param {string} key */
  function headerId(key) {
    return `${id}-${idToken(key)}`;
  }

  /** @param {Element} handle */
  function indexOf(handle) {
    const cellId = handle.closest("th")?.id;
    return headers.findIndex(({ key }) => headerId(key) === cellId);
  }

  function rootFontSize() {
    const { fontSize } = getComputedStyle(document.documentElement);
    return Number.parseFloat(fontSize) || undefined;
  }

  /**
   * @param {Element} handle
   * @returns {Column | null}
   */
  function columnOf(handle) {
    const index = indexOf(handle);
    const header = headers[index];
    if (!header) return null;
    return {
      handle,
      index,
      key: header.key,
      ...columnBounds(header, rootFontSize()),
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

  /**
   * The width of each column that fits its longest value and its name. The
   * browser lays the table out once without wrapping, which counts padding,
   * icons and slots as they are.
   * @returns {{ widths: Record<string, number>; leading: number }} `leading` is the width of the columns before the first header
   */
  function contentWidths() {
    const table = root?.querySelector("table");
    if (!root || !table) return { widths: {}, leading: 0 };
    const elements = [
      root,
      table,
      ...table.querySelectorAll(
        ":scope > colgroup > col, :scope > thead > tr > th",
      ),
    ];
    const styles = elements.map((element) => element.getAttribute("style"));
    // A table that gets shorter for a moment would scroll them and the page.
    const scrolled = [root, table.parentElement].map((element) => ({
      element,
      left: element?.scrollLeft ?? 0,
      top: element?.scrollTop ?? 0,
    }));
    root.style.height = `${root.offsetHeight}px`;
    for (const element of elements.slice(1)) element.removeAttribute("style");
    table.style.cssText =
      "table-layout: auto; width: max-content; min-width: 0; white-space: nowrap";
    table.classList.add("bx--table-resize--measure");

    const widths = measure();
    let leading = 0;
    for (const cell of table.tHead?.rows[0]?.cells ?? []) {
      if (cell.dataset.header !== undefined || cell.scope === "colgroup") break;
      leading += cell.getBoundingClientRect().width;
    }

    table.classList.remove("bx--table-resize--measure");
    elements.forEach((element, index) => {
      const style = styles[index];
      if (style === null) element.removeAttribute("style");
      else element.setAttribute("style", style);
    });
    for (const { element, left, top } of scrolled) {
      if (!element) continue;
      element.scrollLeft = left;
      element.scrollTop = top;
    }
    return { widths, leading };
  }

  /** @param {Element} handle */
  function fit(handle) {
    const column = columnOf(handle);
    if (!column) return;
    const width = fittedWidth(
      headers[column.index],
      contentWidths().widths[column.key],
      rootFontSize(),
    );
    commit(column, widthsWith(column, width));
  }

  /** @param {string} key */
  export function fitColumn(key) {
    for (const cell of tableHead()?.querySelectorAll("th") ?? []) {
      const handle = cell.querySelector(HANDLE);
      if (handle && headerOf(cell)?.key === key) fit(handle);
    }
  }

  /**
   * Fit every column that has a handle, and share the room they leave in the
   * table between them.
   */
  export function fitAll() {
    const before = measure();
    const { widths: content, leading } = contentWidths();
    const rem = rootFontSize();
    let others = leading;
    /** @type {Array<{ key: string; width: number; max: number }>} */
    const columns = [];
    for (const cell of tableHead()?.querySelectorAll("th") ?? []) {
      const header = headerOf(cell);
      if (header && cell.querySelector(HANDLE)) {
        const width = fittedWidth(header, content[header.key], rem);
        const { max } = columnBounds(header, rem);
        columns.push({ key: header.key, width, max });
      } else if (header) {
        others += before[header.key];
      }
    }
    const room = root?.querySelector("table")?.parentElement?.clientWidth ?? 0;
    const widths = { ...before };
    for (const [i, width] of shareRoom(columns, room - others).entries()) {
      widths[columns[i].key] = width;
    }
    dispatch("resize", { key: null, width: null, widths });
  }

  function handleDblclick() {
    if (pressed) fit(pressed);
  }

  function endDrag() {
    drag?.handle.removeAttribute("data-dragging");
    root?.classList.remove("bx--table-resize--dragging");
    drag = null;
    live = null;
    refresh();
  }

  /** @type {import("../utils/pointer-drag.js").PointerDragOptions} */
  const dragOptions = {
    onStart(event) {
      const handle = handleAt(event.target);
      pressed = handle;
      const column = handle && columnOf(handle);
      if (!column) return false;
      drag = { ...column, x: event.clientX, sign: directionOf(handle) };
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
    if (event.key === "Enter") {
      event.preventDefault();
      fit(handle);
      return;
    }
    const inline = inlineKey(event.key, $layoutDirection, handle);
    const key = isAtStart(handle) ? (OPPOSITE[inline] ?? inline) : inline;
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
      const width = widths[headers[indexOf(handle)]?.key ?? ""];
      if (width === undefined) continue;
      handle.setAttribute("aria-valuenow", String(Math.round(width)));
    }
  }

  /**
   * A cut name shows in a tooltip on what takes the focus in its header, and
   * under the pointer.
   */
  function findCutNames() {
    cutNames = [
      ...(tableHead()?.querySelectorAll(".bx--table-resize__name") ?? []),
    ]
      .filter((name) => name.scrollHeight > name.clientHeight)
      .flatMap((name) => {
        const text = name.textContent?.trim() ?? "";
        const button = name.closest("button");
        const anchors = button
          ? [button]
          : [name.parentElement, name.closest("th")?.querySelector(HANDLE)];
        return anchors.flatMap((anchor) =>
          anchor instanceof HTMLElement ? [{ anchor, text }] : [],
        );
      });
  }

  function refresh() {
    if (drag || !connected) return;
    setValues();
    findCutNames();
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
    element.addEventListener("dblclick", handleDblclick);
    const table = element.querySelector("table");
    const stopObserving = table ? observeResize(table, refresh) : noop;
    disconnect = () => {
      action.destroy();
      element.removeEventListener("keydown", handleKeydown);
      element.removeEventListener("dblclick", handleDblclick);
      stopObserving();
    };
  }

  // In Svelte 3 the element is bound after this mounts.
  $: connect(root);

  /** @param {unknown[]} _changed */
  async function refreshAfter(..._changed) {
    await tick();
    refresh();
  }

  $: refreshAfter(root, headers);

  onMount(() => () => {
    disconnect?.();
    connected = null;
  });
</script>

{#each cutNames as { anchor, text } (anchor)}
  <AnchoredTooltip {anchor} {text} enabled={!drag} passEscapeWhenFocused />
{/each}
