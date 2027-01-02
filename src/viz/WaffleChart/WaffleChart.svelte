<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @event {{ item: import("../utils/shares.js").ShareItem<Id>; items: ReadonlyArray<import("../utils/shares.js").ShareItem<Id>> | null; value: number; share: number; pct: number; index: number; originalEvent: Event }} select Fires when a part is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {div} */

  /**
   * Specify the parts, in drawing order.
   * @type {ReadonlyArray<import("../utils/shares.js").ShareItem<Id>>}
   */
  export let data = [];

  /**
   * Specify the accessible name. Each part and its share is appended to it.
   * Leave empty to mark the chart as decorative.
   */
  export let label = "";

  /** Set to `false` to hide the legend under the grid */
  export let legend = true;

  /**
   * Specify what is written next to each legend label.
   * @type {"value" | "percent"}
   */
  export let valueType = "percent";

  /**
   * Specify how values are written when `valueType` is `"value"`:
   * `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Specify the number of rows */
  export let rows = 10;

  /** Specify the number of columns */
  export let columns = 10;

  /**
   * Specify the most parts to draw. Parts past the limit fold into one
   * trailing part, so sort by value first to fold the smallest.
   * @type {number | undefined}
   */
  export let maxSegments = undefined;

  /** Specify the label of the folded part */
  export let otherLabel = "Other";

  /**
   * Specify the colors of the parts. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  /**
   * Specify the ids of the parts that matter. The rest turn gray.
   * @type {ReadonlyArray<Id> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify the cell size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make each legend entry a toggle that highlights its part */
  export let selectable = false;

  /**
   * Specify the selected part id. The folded part has the id `"other"`.
   * @type {Id | undefined}
   */
  export let selected = undefined;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `data` */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { shareParts } from "../utils/share-parts.js";
  import { getShares } from "../utils/shares.js";
  import { allocateCells, layoutCells } from "../utils/waffle.js";

  const localeContext = getLocaleContext();

  const pageColors = getPageColors();

  const dispatch = createEventDispatcher();

  let focusedIndex = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: shares = getShares(data, { maxSegments, otherLabel });
  $: parts = shareParts(shares.segments, {
    palette,
    valueType,
    formatValue: resolveFormat(format, effectiveLocale),
    locale: effectiveLocale,
    pinned: $pageColors,
    highlight,
  });
  // Depends on the shares and the grid only, so selection never lays out.
  $: cells = layoutCells(
    allocateCells(
      shares.segments.map((segment) => segment.share),
      rows * columns,
    ),
    rows,
    columns,
  );
  $: ready = !loading && !error && data.length > 0;
  $: list = parts.map((part) => `${part.label} ${part.text}`).join(", ");
  $: name = [label, list].filter(Boolean).join(": ");
  $: selectedIndex = selectable
    ? parts.findIndex((part) => part.id === selected)
    : -1;
  $: tabStopIndex = Math.min(focusedIndex, Math.max(parts.length - 1, 0));

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {(typeof parts)[number]} part
   * @param {Event} originalEvent
   */
  function select(part, originalEvent) {
    selected = selected === part.id ? undefined : part.id;
    focusedIndex = part.segment.index;
    dispatch("select", { ...part.segment, originalEvent });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-waffle={true}
  class:bx--viz-waffle--sm={size === "sm"}
  class:bx--viz-waffle--lg={size === "lg"}
  class:bx--viz-waffle--has-selection={selectedIndex !== -1}
  role={selectable || (label && !ready) ? "group" : label ? "img" : undefined}
  aria-label={(ready && !selectable && label ? name : label) || undefined}
  aria-hidden={selectable || label || legend || error ? undefined : "true"}
  aria-busy={loading ? "true" : undefined}
  style:--bx-viz-columns={columns}
  style:--bx-viz-rows={rows}
  {...$$restProps}
>
  {#if loading}
    <div
      class:bx--viz-waffle__box={true}
      class:bx--skeleton__placeholder={true}
    ></div>
    {#if legend}
      <SkeletonText noMargin width="60%" />
    {/if}
  {:else if error}
    <div
      class:bx--viz-waffle__box={true}
      class:bx--viz-state={true}
      class:bx--viz-state--error={true}
    >
      <slot name="error">{errorText}</slot>
    </div>
  {:else if data.length === 0}
    <div class:bx--viz-waffle__box={true} class:bx--viz-state={true}>
      <slot name="empty">{emptyText}</slot>
    </div>
  {:else}
    <div class:bx--viz-waffle__grid={true} aria-hidden="true">
      <!-- eslint-disable-next-line svelte/no-index-key -- a cell is its place in the grid -->
      {#each cells as part, i (i)}
        <span
          class:bx--viz-waffle__cell={true}
          class:bx--viz-waffle__cell--empty={part === -1}
          class:bx--viz-waffle__cell--selected={part === selectedIndex}
          style:--bx-viz-color={part === -1 ? undefined : parts[part].color}
        ></span>
      {/each}
    </div>
    {#if legend}
      <ul
        class:bx--viz-waffle__legend={true}
        aria-hidden={label && !selectable ? "true" : undefined}
        use:rovingButtons={{
          enabled: selectable,
          selector: ".bx--viz-waffle__key",
          orientation: "both",
          getActiveIndex: () => tabStopIndex,
          onMove: moveTo,
        }}
      >
        {#each parts as part, i (part.id)}
          <li
            class:bx--viz-waffle__item={true}
            class:bx--viz-waffle__item--selected={part.id === selected}
            style:--bx-viz-color={part.color}
          >
            {#if selectable}
              <button
                type="button"
                class:bx--viz-waffle__key={true}
                tabindex={i === tabStopIndex ? 0 : -1}
                aria-pressed={part.id === selected}
                on:click={(event) => select(part, event)}
                on:focus={() => (focusedIndex = i)}
              >
                <span class:bx--viz-waffle__swatch={true}></span>
                <bdi class:bx--viz-waffle__label={true}>{part.label}</bdi>
                <span class:bx--viz-waffle__value={true}
                  ><bdi>{part.text}</bdi></span
                >
              </button>
            {:else}
              <span class:bx--viz-waffle__swatch={true}></span>
              <bdi class:bx--viz-waffle__label={true}>{part.label}</bdi>
              <span class:bx--viz-waffle__value={true}
                ><bdi>{part.text}</bdi></span
              >
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
