<script>
  /**
   * @template [Id=any]
   * @event {null} cancel
   */

  /**
   * Override the total items selected text. `hidden` is how many of the
   * selected rows a search or filter hides, which an action still takes.
   * `locale` is the one of the table or of `setLocaleContext`.
   * @type {(totalSelected: number, hidden: number, locale?: string) => string}
   */
  export let formatTotalSelected = function formatTotalSelected(
    totalSelected,
    hidden,
    locale,
  ) {
    const selected = `${totalSelected.toLocaleString(locale)} item${totalSelected === 1 ? "" : "s"} selected`;
    return hidden > 0
      ? `${selected}, ${hidden.toLocaleString(locale)} hidden`
      : selected;
  };

  /**
   * Specify the number of selected rows, when it isn't the number of
   * selected ids: for example, when rows on other pages of a server are
   * selected too. It is passed to `formatTotalSelected` and shows the bar
   * when it's above `0`.
   * @type {number | undefined}
   */
  export let totalSelected = undefined;

  /** Specify the text of the cancel button. The `cancel` slot replaces it. */
  export let cancelText = "Cancel";

  /**
   * Use a boolean to show or hide the toolbar.
   * @type {undefined | boolean}
   */
  export let active = undefined;

  /**
   * Specify the selected IDs for standalone usage.
   * This is unnecessary if using this component with `DataTable`.
   * @type {ReadonlyArray<Id>}
   */
  export let selectedIds = [];

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import { readable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import { returnFocus } from "../utils/focus.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();

  /** @type {ReadonlyArray<unknown>} */
  let batchSelectedIds = [];
  /** @type {null | HTMLDivElement} */
  let wrapperRef = null;
  let prevShowActions = false;

  const dispatch = createEventDispatcher();

  const ctx = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<undefined | { rows: ReadonlyArray<{ id: unknown }>; shown: number; locale?: string }>} */
  const tableFilters = ctx?.tableFilters ?? readable(undefined);
  /** @type {import("svelte/store").Readable<undefined | ReadonlyArray<unknown>>} */
  const matchedRowIds = ctx?.matchedRowIds ?? readable(undefined);

  function cancel() {
    const shouldContinue = dispatch("cancel", null, { cancelable: true });

    if (shouldContinue) {
      ctx?.resetSelectedRowIds?.();
    }
  }

  /** @type {undefined | (() => void)} */
  let unsubscribe;

  // Subscribe to DataTable context if available, otherwise use selectedIds prop
  if (ctx?.batchSelectedIds) {
    unsubscribe = ctx.batchSelectedIds.subscribe(
      /** @param {ReadonlyArray<unknown>} value */
      (value) => {
        batchSelectedIds = value;
      },
    );
  }

  // For standalone usage, watch the selectedIds prop
  $: if (!ctx?.batchSelectedIds) {
    batchSelectedIds = selectedIds;
  }

  $: count = totalSelected ?? batchSelectedIds.length;
  $: hidden = countHidden(batchSelectedIds, $matchedRowIds, $tableFilters);

  /**
   * A selected id that isn't in the table, as one on another page of a server,
   * isn't hidden by a filter.
   * @param {ReadonlyArray<unknown>} selected
   * @param {ReadonlyArray<unknown> | undefined} matched
   * @param {{ rows: ReadonlyArray<{ id: unknown }>; shown: number } | undefined} table
   */
  function countHidden(selected, matched, table) {
    if (selected.length === 0 || !matched || !table) return 0;
    if (table.shown === table.rows.length) return 0;
    const shown = new Set(matched);
    const ids = new Set(selected);
    return table.rows.filter(({ id }) => ids.has(id) && !shown.has(id)).length;
  }

  $: showActions = active ?? count > 0;
  $: inertProps = showActions ? {} : { inert: true };

  let overflowVisible = false;

  const ctxToolbar = getContext("carbon:Toolbar");
  /** @type {undefined | (() => void)} */
  let unsubscribeOverflow;

  if (ctxToolbar?.overflowVisible) {
    unsubscribeOverflow = ctxToolbar.overflowVisible.subscribe(
      /** @param {boolean} value */
      (value) => {
        overflowVisible = value;
      },
    );
  }

  $: if (ctxToolbar?.batchActionsActive) {
    ctxToolbar.batchActionsActive.set(showActions);
  }

  $: {
    if (
      prevShowActions &&
      !showActions &&
      wrapperRef?.contains(document.activeElement)
    ) {
      // The bar is about to go inert while it still contains focus (e.g.
      // Cancel was just activated). Move focus to a stable element before
      // the browser drops it to `document.body`, unless an action handler
      // moved it elsewhere in the meantime.
      tick().then(() => returnFocus(ctxToolbar?.getRef?.(), wrapperRef));
    }
    prevShowActions = showActions;
  }

  onMount(() => {
    return () => {
      unsubscribe?.();
      unsubscribeOverflow?.();
    };
  });
</script>

{#if !overflowVisible}
  <div
    bind:this={wrapperRef}
    class:bx--batch-actions={true}
    class:bx--batch-actions--active={showActions}
    {...$$restProps}
  >
    <!-- Keep the summary outside `inert`: a live region that enters or
         leaves the accessibility tree with its text is not announced. -->
    <div class:bx--batch-summary={true}>
      <p
        class:bx--batch-summary__para={true}
        aria-live="polite"
        aria-atomic="true"
      >
        <span>
          {formatTotalSelected(
            count,
            hidden,
            $tableFilters?.locale ?? $localeContext.locale,
          )}
        </span>
      </p>
    </div>
    <div class:bx--action-list={true} {...inertProps}>
      <slot />
      <Button
        size="default"
        class="bx--batch-summary__cancel"
        tabindex={showActions ? "0" : "-1"}
        on:click={cancel}
      >
        <slot name="cancel">{cancelText}</slot>
      </Button>
    </div>
  </div>
{/if}
