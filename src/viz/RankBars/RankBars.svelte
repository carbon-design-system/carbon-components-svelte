<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @event {{ row: import("../utils/rank.js").RankRow<Id>; originalEvent: Event }} select Fires when a row is activated by click or keyboard. Requires `selectable`.
   * @event {import("../utils/rank.js").RankRow<Id> | null} hover Fires when the pointer or focus enters a row, and with `null` when it leaves. Requires `selectable`.
   */

  /**
   * @slot {{ row: import("../utils/rank.js").RankRow<Id> }} label
   * @slot {{ row: import("../utils/rank.js").RankRow<Id>; formattedValue: string }} value
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {table} */

  /**
   * Specify the items. They are sorted by value unless `sort` is `"none"`.
   * @type {ReadonlyArray<import("../utils/rank.js").RankItem<Id>>}
   */
  export let data = [];

  /**
   * Specify the accessible name, used as the table caption.
   */
  export let label = "";

  /**
   * Specify how many rows to keep.
   * @type {number | undefined}
   */
  export let top = undefined;

  /** Set to `true` to fold the rows past `top` into one trailing row */
  export let other = false;

  /** Specify the label of the folded row */
  export let otherLabel = "Other";

  /**
   * Specify the row order. `"value"` ranks by value; `"none"` keeps the
   * input order.
   * @type {"none" | "value"}
   */
  export let sort = "value";

  /** Set to `true` to hide the rank numbers */
  export let hideRank = false;

  /**
   * Specify what is written at the end of each row.
   * `"percent"` writes the share of the total of every item.
   * @type {"value" | "percent"}
   */
  export let valueType = "value";

  /**
   * Specify how values are written when `valueType` is `"value"`:
   * `Intl.NumberFormat` options or a function. Numbers are exact by default.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the bar color. An item's own `color` wins.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the ids of the items that matter. The rest turn gray.
   * @type {ReadonlyArray<Id> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify what the `marker` of an item is. It is written below the rows, and
   * a screen reader hears it with each marked value.
   */
  export let markerText = "Usual";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make rows selectable */
  export let selectable = false;

  /**
   * Specify the selected item id. The folded row has the id `"other"`.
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
   * Override the column headers, which only screen readers read.
   * @type {{ rank?: string; item?: string; value?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the table element.
   * @bindable readonly
   * @type {null | HTMLTableElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import {
    formatPercent,
    formatShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { CONTEXT_COLOR } from "../utils/page-colors.js";
  import { getRanks } from "../utils/rank.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  let focusedIndex = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: ranks = getRanks(data, {
    top,
    other,
    otherLabel,
    sort: sort !== "none",
  });
  // An id that no row shows never turns them all gray.
  $: marked = highlight?.some((id) =>
    ranks.rows.some((row) => row.items === null && row.item.id === id),
  )
    ? highlight
    : undefined;
  $: formatValue = resolveFormat(format ?? {}, effectiveLocale);
  $: write = (/** @type {import("../utils/rank.js").RankRow<Id>} */ row) =>
    valueType === "percent"
      ? formatShare(row.share, row.rounded, effectiveLocale)
      : formatValue(row.value);
  $: writeMarker = (
    /** @type {import("../utils/rank.js").RankRow<Id>} */ {
      marker,
      markerShare,
    },
  ) =>
    valueType === "percent"
      ? formatPercent(markerShare, { locale: effectiveLocale, digits: 0 })
      : formatValue(marker ?? 0);
  $: hasMarkers =
    !loading && !error && ranks.rows.some((row) => row.marker !== null);
  $: headers = { rank: "Rank", item: "Item", value: "Value", ...translations };
  $: columnCount = hideRank ? 3 : 4;
  $: empty = !loading && !error && data.length === 0;
  $: tabStopIndex =
    focusedIndex >= 0 && focusedIndex < ranks.rows.length
      ? focusedIndex
      : Math.max(
          0,
          ranks.rows.findIndex((row) => row.item.id === selected),
        );

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {(typeof ranks.rows)[number]} row
   * @param {Event} originalEvent
   */
  function select(row, originalEvent) {
    selected = row.item.id;
    dispatch("select", { row, originalEvent });
  }
</script>

<div class:bx--viz-rank-bars__box={true}>
  <table
    bind:this={ref}
    class:bx--viz-rank-bars={true}
    class:bx--viz-rank-bars--sm={size === "sm"}
    class:bx--viz-rank-bars--lg={size === "lg"}
    class:bx--viz-rank-bars--selectable={selectable}
    aria-busy={loading ? "true" : undefined}
    style:--bx-viz-color={vizColor(color)}
    use:rovingButtons={{
      enabled: selectable,
      selector: ".bx--viz-rank-bars__button",
      orientation: "vertical",
      getActiveIndex: () => tabStopIndex,
      onMove: moveTo,
    }}
    {...$$restProps}
  >
    {#if label}
      <caption class:bx--visually-hidden={true}>
        {label}
      </caption>
    {/if}
    <thead class:bx--visually-hidden={true}>
      <tr>
        {#if !hideRank}
          <th scope="col">{headers.rank}</th>
        {/if}
        <th scope="col">{headers.item}</th>
        {#if hasMarkers}
          <th scope="col">{markerText}</th>
        {:else}
          <td></td>
        {/if}
        <th scope="col">{headers.value}</th>
      </tr>
    </thead>
    <tbody>
      {#if loading}
        <!-- eslint-disable svelte/no-index-key -- skeleton rows are placeholders -->
        {#each Array.from({ length: top ?? 5 }) as _, i (i)}
          <!-- eslint-enable svelte/no-index-key -->
          <tr aria-hidden="true">
            {#if !hideRank}
              <td class:bx--viz-rank-bars__rank={true}>
                <SkeletonText noMargin width="8px" />
              </td>
            {/if}
            <td class:bx--viz-rank-bars__label={true}>
              <SkeletonText noMargin width="96px" />
            </td>
            <td class:bx--viz-rank-bars__track-cell={true}>
              <div
                class:bx--viz-rank-bars__skeleton={true}
                class:bx--skeleton__placeholder={true}
                style:--bx-viz-pct={100 / (i + 1)}
              ></div>
            </td>
            <td class:bx--viz-rank-bars__value={true}>
              <SkeletonText noMargin width="32px" />
            </td>
          </tr>
        {/each}
      {:else if error}
        <tr>
          <td colspan={columnCount}>
            <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
              <slot name="error">{errorText}</slot>
            </div>
          </td>
        </tr>
      {:else if empty}
        <tr>
          <td colspan={columnCount}>
            <div class:bx--viz-state={true}>
              <slot name="empty">{emptyText}</slot>
            </div>
          </td>
        </tr>
      {:else}
        {#each ranks.rows as row, i (row.item.id)}
          <!-- The row click is a pointer convenience. The button is the accessible path. -->
          <tr
            class:bx--viz-rank-bars__row={true}
            class:bx--viz-rank-bars__row--other={row.items !== null}
            class:bx--viz-rank-bars__row--selected={selectable &&
              row.item.id === selected}
            style:--bx-viz-pct={row.pct}
            style:--bx-viz-color={row.items === null
              ? marked && !marked.includes(row.item.id)
                ? CONTEXT_COLOR
                : vizColor(row.item.color)
              : "var(--cds-viz-neutral)"}
            on:click={selectable ? (event) => select(row, event) : undefined}
            on:mouseenter={selectable
              ? () => dispatch("hover", row)
              : undefined}
            on:mouseleave={selectable
              ? () => dispatch("hover", null)
              : undefined}
          >
            {#if !hideRank}
              <td class:bx--viz-rank-bars__rank={true}>{row.rank ?? ""}</td>
            {/if}
            <th scope="row" class:bx--viz-rank-bars__label={true}>
              {#if selectable}
                <button
                  type="button"
                  class:bx--viz-rank-bars__button={true}
                  aria-pressed={row.item.id === selected}
                  tabindex={i === tabStopIndex ? 0 : -1}
                  on:click|stopPropagation={(event) => select(row, event)}
                  on:focus={() => {
                    focusedIndex = i;
                    dispatch("hover", row);
                  }}
                  on:blur={() => dispatch("hover", null)}
                >
                  <slot name="label" {row}>
                    <span class:bx--viz-rank-bars__name={true} use:overflowTitle
                      >{row.item.label}</span
                    >
                  </slot>
                </button>
              {:else if row.items === null && row.item.href}
                <a class:bx--link={true} href={row.item.href}>
                  <slot name="label" {row}>
                    <span class:bx--viz-rank-bars__name={true} use:overflowTitle
                      >{row.item.label}</span
                    >
                  </slot>
                </a>
              {:else}
                <slot name="label" {row}>
                  <span class:bx--viz-rank-bars__name={true} use:overflowTitle
                    >{row.item.label}</span
                  >
                </slot>
              {/if}
            </th>
            <td
              class:bx--viz-rank-bars__track-cell={true}
              aria-hidden={hasMarkers ? undefined : "true"}
            >
              <div class:bx--viz-rank-bars__track={true}>
                <div class:bx--viz-rank-bars__bar={true}></div>
                {#if row.marker !== null}
                  <div
                    class:bx--viz-rank-bars__marker={true}
                    style:--bx-viz-pct={row.markerPct}
                  ></div>
                {/if}
              </div>
              {#if row.marker !== null}
                <span class:bx--visually-hidden={true}>{writeMarker(row)}</span>
              {/if}
            </td>
            <td class:bx--viz-rank-bars__value={true}>
              <slot name="value" {row} formattedValue={write(row)}>
                <bdi>{write(row)}</bdi>
              </slot>
            </td>
          </tr>
        {/each}
      {/if}
    </tbody>
  </table>
  {#if hasMarkers}
    <div class:bx--viz-legend={true} aria-hidden="true">
      <span class:bx--viz-legend__name={true}>
        <span class:bx--viz-rank-bars__key={true}></span>
        <bdi>{markerText}</bdi>
      </span>
    </div>
  {/if}
</div>
