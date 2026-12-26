<script context="module">
  // Compute the visible page window directly instead of
  // materializing a `total`-length array and slicing it down,
  // since the rendered window is bounded by `shown`.
  /**
   * @param {number} total
   * @param {number} startOffset
   * @param {number} front
   * @param {number} back
   * @returns {number[]}
   */
  function computePageWindow(total, startOffset, front, back) {
    const start = startOffset + front;
    const end = total - back - 1;
    /** @type {number[]} */
    const window = [];

    for (let i = start; i < end; i++) {
      window.push(i);
    }

    return window;
  }

  /**
   * Resolve "inside"/"outside" to a concrete side for the previous ("start")
   * or next ("end") button; concrete positions pass through.
   * @param {"top" | "right" | "bottom" | "left" | "outside" | "inside"} position
   * @param {"start" | "end"} edge
   * @returns {"top" | "right" | "bottom" | "left"}
   */
  function edgeTooltipPosition(position, edge) {
    if (position === "inside") return edge === "start" ? "right" : "left";
    if (position === "outside") return edge === "start" ? "left" : "right";
    return position;
  }
</script>

<script>
  /**
   * @event change - Fires after every user interaction
   * @property {number} page
   * @event click:button--previous
   * @property {number} page
   * @event click:button--next
   * @property {number} page
   */

  /**
   * Specify the current page index.
   * @bindable writable
   */
  export let page = 1;

  /** Specify the total number of pages */
  export let total = 10;

  /** Specify the total number of pages to show */
  export let shown = 10;

  /** Set to `true` to loop the navigation */
  export let loop = false;

  /**
   * Specify the link for each page, such as a URL with a `page` query
   * parameter.
   * Pages and the previous and next buttons render as links, and choosing
   * a page in an overflow select follows its link. A click with a modifier
   * key opens the link elsewhere and leaves `page` as it is.
   * @type {((page: number) => string) | undefined}
   */
  export let pageHref = undefined;

  /** Specify the accessible name of the navigation landmark */
  export let labelText = "pagination";

  /** Specify the forward button text */
  export let forwardText = "Next page";

  /** Specify the backward button text */
  export let backwardText = "Previous page";

  /**
   * Set the position of the tooltip relative to the pagination buttons.
   * @type {"top" | "right" | "bottom" | "left" | "outside" | "inside"}
   */
  export let tooltipPosition = "bottom";

  /**
   * Override the page text, which names each page button.
   * @type {(page: number) => string}
   */
  export let pageText = function pageText(page) {
    return `Page ${page}`;
  };

  /**
   * Override the page range text. It follows the page text in the
   * announcement made when the page changes ("Page 3 of 10").
   * @type {(current: number, total: number) => string}
   */
  export let pageRangeText = function pageRangeText(_current, total) {
    return `of ${total.toLocaleString()}`;
  };

  /**
   * Override the accessible label for the overflow page select.
   * @type {(total: number) => string}
   */
  export let pageSelectLabelText = function pageSelectLabelText(_total) {
    return "Select page number";
  };

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinCaretLeft from "../icons/CaretLeft.svelte";
  import BuiltinCaretRight from "../icons/CaretRight.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { isModifiedClick } from "../utils/modified-click.js";
  import PaginationItem from "./PaginationItem.svelte";
  import PaginationOverflow from "./PaginationOverflow.svelte";

  const { CaretLeft = BuiltinCaretLeft, CaretRight = BuiltinCaretRight } =
    getIconContext();

  const dispatch = createEventDispatcher();
  const MIN = 4;

  // number of overflow pages near the beginning of the nav
  let front = 0;

  // number of overflow pages near the end of the nav
  let back = 0;

  // Keep the page in range when `total` shrinks, as Pagination does.
  $: if (page > total) page = Math.max(total, 1);

  // The page the user last chose in this instance, or null. Two navs bound
  // to one `page` (above and below a table) both see the change; only the
  // one the user acted on writes it to its live region.
  /** @type {number | null} */
  let statusPage = null;
  $: if (statusPage !== null && page !== statusPage) statusPage = null;

  // number of nav overflow or items that may appear
  $: fit = Math.max(shown, MIN);
  $: startOffset = fit <= MIN && page > 1 ? 0 : 1;
  $: if (fit >= total) {
    front = 0;
    back = 0;
  }
  $: if (fit < total) {
    const split = Math.ceil(fit / 2) - 1;

    front = page - split;
    back = total - page - (fit - split) + 2;

    if (front <= 1) {
      back -= front <= 0 ? Math.abs(front) + 1 : 0;
      front = 0;
    }

    if (back <= 1) {
      front -= back <= 0 ? Math.abs(back) + 1 : 0;
      back = 0;
    }
  }

  // all enumerable items to render in between
  // overflow menus
  $: items = computePageWindow(total, startOffset, front, back);

  $: previousPage = page > 1 ? page - 1 : loop ? total : undefined;
  $: nextPage = page < total ? page + 1 : loop ? 1 : undefined;

  /** @param {MouseEvent} event */
  function opensElsewhere(event) {
    return pageHref !== undefined && isModifiedClick(event);
  }
</script>

<nav aria-label={labelText} class:bx--pagination-nav={true} {...$$restProps}>
  <ul class:bx--pagination-nav__list={true}>
    <li class:bx--pagination-nav__list-item={true}>
      <Button
        size="default"
        kind="ghost"
        tooltipAlignment="center"
        tooltipPosition={edgeTooltipPosition(tooltipPosition, "start")}
        iconDescription={backwardText}
        disabled={!loop && page === 1}
        icon={CaretLeft}
        href={previousPage === undefined ? undefined : pageHref?.(previousPage)}
        on:click={(event) => {
          if (opensElsewhere(event)) return;
          if (page <= 1) {
            if (loop) page = total;
          } else {
            page--;
          }
          dispatch("click:button--previous", { page });
          statusPage = page;
          dispatch("change", { page });
        }}
      />
    </li>
    {#if fit > MIN || (fit <= MIN && page <= 1)}
      <PaginationItem
        page={1}
        label={pageText(1)}
        active={page === 1}
        href={pageHref?.(1)}
        on:click={(event) => {
          if (opensElsewhere(event)) return;
          page = 1;
          statusPage = page;
          dispatch("change", { page });
        }}
      />
    {/if}
    <PaginationOverflow
      {total}
      {pageText}
      {pageSelectLabelText}
      {pageHref}
      fromIndex={startOffset}
      count={front}
      on:select={(event) => {
        page = event.detail.index;
        statusPage = page;
        dispatch("change", { page });
      }}
    />
    {#each items as item (item)}
      <PaginationItem
        page={item + 1}
        label={pageText(item + 1)}
        active={page === item + 1}
        href={pageHref?.(item + 1)}
        on:click={(event) => {
          if (opensElsewhere(event)) return;
          page = item + 1;
          statusPage = page;
          dispatch("change", { page });
        }}
      />
    {/each}
    <PaginationOverflow
      {total}
      {pageText}
      {pageSelectLabelText}
      {pageHref}
      fromIndex={total - back - 1}
      count={back}
      on:select={(event) => {
        page = event.detail.index;
        statusPage = page;
        dispatch("change", { page });
      }}
    />
    {#if total > 1}
      <PaginationItem
        page={total}
        label={pageText(total)}
        active={page === total}
        href={pageHref?.(total)}
        on:click={(event) => {
          if (opensElsewhere(event)) return;
          page = total;
          statusPage = page;
          dispatch("change", { page });
        }}
      />
    {/if}
    <li class:bx--pagination-nav__list-item={true}>
      <Button
        size="default"
        kind="ghost"
        tooltipAlignment="center"
        tooltipPosition={edgeTooltipPosition(tooltipPosition, "end")}
        iconDescription={forwardText}
        disabled={!loop && page === total}
        icon={CaretRight}
        href={nextPage === undefined ? undefined : pageHref?.(nextPage)}
        on:click={(event) => {
          if (opensElsewhere(event)) return;
          if (page >= total) {
            if (loop) page = 1;
          } else {
            page++;
          }
          dispatch("click:button--next", { page });
          statusPage = page;
          dispatch("change", { page });
        }}
      />
    </li>
  </ul>
  <div
    aria-live="polite"
    aria-atomic="true"
    class:bx--pagination-nav__accessibility-label={true}
  >
    {#if statusPage !== null}
      {pageText(page)}
      {pageRangeText(page, total)}
    {/if}
  </div>
</nav>
