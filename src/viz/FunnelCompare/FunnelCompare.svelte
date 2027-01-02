<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @event {{ funnel: { id: Id; label: string }; stage: import("../utils/funnel.js").FunnelRow<Id>; originalEvent: Event }} select Fires when a bar is activated by click or keyboard. Requires `selectable`.
   * @event {{ funnel: { id: Id; label: string }; stage: import("../utils/funnel.js").FunnelRow<Id> } | null} hover Fires when the pointer or focus enters a bar, and with `null` when it leaves. Requires `selectable`.
   */

  /**
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `funnels`.
   */

  /** @restProps {table} */

  /**
   * Specify the funnels to compare, each with its stages. Stages are lined
   * up by `id` across funnels. One that only a later funnel has goes after
   * the stage before it there.
   * @type {ReadonlyArray<{ id: Id; label: string; stages: ReadonlyArray<import("../utils/funnel.js").FunnelStage<Id>>; color?: import("../utils/tokens.js").VizColor }>}
   */
  export let funnels = [];

  /**
   * Specify the accessible name, used as the table caption.
   */
  export let label = "";

  /**
   * Specify what bars are scaled against. `"shared"` uses the largest
   * stage of any funnel, so bars compare across columns. `"independent"`
   * uses each funnel's own largest stage, so only the shapes compare.
   * @type {"shared" | "independent"}
   */
  export let scale = "shared";

  /**
   * Specify whether to close with each funnel's overall conversion.
   * @type {"overall" | "none"}
   */
  export let rate = "overall";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the bar color. A funnel's own `color` overrides it.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make bars selectable */
  export let selectable = false;

  /**
   * Specify the selected bar, by funnel and stage id.
   * @type {{ funnel: Id; stage: Id } | null}
   */
  export let selected = null;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `funnels` */
  export let emptyText = "No data";

  /**
   * Override the header of the last row, `overall`, and the words that only
   * screen readers read: the header of the first column, and what a cell says
   * when a funnel has no such stage.
   * @type {{ stage?: string; overall?: string; none?: string }}
   */
  export let translations = {};

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLTableElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { formatPercent, resolveFormat } from "../utils/format-compact.js";
  import { getFunnelStats } from "../utils/funnel.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  const SKELETON_WIDTHS = [100, 65, 40, 20];

  const dispatch = createEventDispatcher();

  let focusedIndex = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: columns = funnels.map((funnel) => ({
    id: funnel.id,
    label: funnel.label,
    color: vizColor(funnel.color),
    stats: getFunnelStats(funnel.stages),
  }));
  $: largest = Math.max(0, ...columns.map((column) => column.stats.max));
  $: ready = !loading && !error && funnels.length > 0;
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: percent = (/** @type {number | null} */ ratio) =>
    ratio === null
      ? ""
      : formatPercent(ratio, { locale: effectiveLocale, digits: 0 });
  $: headers = {
    stage: "Stage",
    overall: "Overall conversion",
    none: "None",
    ...translations,
  };
  $: rows = lineUp(columns, scale === "shared" ? largest : null);
  $: buttonCount = columns.reduce((n, { stats }) => n + stats.rows.length, 0);
  $: tabStopIndex = Math.min(focusedIndex, Math.max(buttonCount - 1, 0));
  // Named in the template, so a change of selection reaches every cell.
  $: selectedKey =
    selectable && selected !== null
      ? JSON.stringify([selected.funnel, selected.stage])
      : null;

  /**
   * Stages by id, with a cell per funnel. `index` counts the cells that have
   * a stage, since only those have a button.
   *
   * @param {typeof columns} list
   * @param {number | null} max - `null` scales each funnel on its own.
   */
  function lineUp(list, max) {
    /** @type {import("../utils/funnel.js").FunnelStage<Id>[]} */
    const stages = [];
    for (const { stats } of list) {
      let place = 0;
      for (const { stage } of stats.rows) {
        const found = stages.findIndex(({ id }) => id === stage.id);
        if (found === -1) stages.splice(place, 0, stage);
        place = found === -1 ? place + 1 : found + 1;
      }
    }
    let index = -1;
    return stages.map(({ id, label }) => ({
      id,
      label,
      cells: list.map((column) => {
        const row = column.stats.rows.find(({ stage }) => stage.id === id);
        const denominator = max ?? column.stats.max;
        if (row) index++;
        return {
          key: JSON.stringify([column.id, id]),
          column,
          row,
          index,
          pct:
            row && denominator > 0 ? (row.stats.value / denominator) * 100 : 0,
        };
      }),
    }));
  }

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /** @param {(typeof rows)[number]["cells"][number]} cell */
  function detailOf({ column, row }) {
    return { funnel: { id: column.id, label: column.label }, stage: row };
  }

  /**
   * @param {(typeof rows)[number]["cells"][number]} cell
   * @param {Event} originalEvent
   */
  function select(cell, originalEvent) {
    if (!cell.row) return;
    selected = { funnel: cell.column.id, stage: cell.row.stage.id };
    focusedIndex = cell.index;
    dispatch("select", { ...detailOf(cell), originalEvent });
  }
</script>

<div class:bx--viz-funnel-compare__box={true}>
  <table
    bind:this={ref}
    class:bx--viz-funnel-compare={true}
    class:bx--viz-funnel-compare--sm={size === "sm"}
    class:bx--viz-funnel-compare--lg={size === "lg"}
    class:bx--viz-funnel-compare--selectable={selectable}
    aria-busy={loading ? "true" : undefined}
    style:--bx-viz-color={vizColor(color)}
    style:--bx-viz-funnels={columns.length}
    use:rovingButtons={{
      enabled: selectable,
      selector: ".bx--viz-funnel-compare__button",
      orientation: "grid",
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
    <thead>
      <tr>
        <th scope="col">
          <span class:bx--visually-hidden={true}>{headers.stage}</span>
        </th>
        {#each error ? [] : columns as column (column.id)}
          <th scope="col" class:bx--viz-funnel-compare__head={true}>
            <bdi>{column.label}</bdi>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#if loading}
        <!-- eslint-disable svelte/no-index-key -- skeleton rows are placeholders -->
        {#each SKELETON_WIDTHS as pct, i (i)}
          <!-- eslint-enable svelte/no-index-key -->
          <tr aria-hidden="true">
            <td class:bx--viz-funnel-compare__label={true}>
              <SkeletonText noMargin width="96px" />
            </td>
            <!-- eslint-disable svelte/no-index-key -- skeleton cells are placeholders -->
            {#each Array.from( { length: Math.max(columns.length, 1) } ) as _, c (c)}
              <!-- eslint-enable svelte/no-index-key -->
              <td class:bx--viz-funnel-compare__cell={true}>
                <div
                  class:bx--viz-funnel-compare__skeleton={true}
                  class:bx--skeleton__placeholder={true}
                  style:--bx-viz-pct={pct}
                ></div>
              </td>
            {/each}
          </tr>
        {/each}
      {:else if error}
        <tr>
          <td colspan={columns.length + 1}>
            <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
              <slot name="error">{errorText}</slot>
            </div>
          </td>
        </tr>
      {:else if funnels.length === 0}
        <tr>
          <td>
            <div class:bx--viz-state={true}>
              <slot name="empty">{emptyText}</slot>
            </div>
          </td>
        </tr>
      {:else}
        {#each rows as row (row.id)}
          <tr class:bx--viz-funnel-compare__row={true}>
            <th scope="row" class:bx--viz-funnel-compare__label={true}>
              <span class:bx--viz-funnel-compare__name={true} use:overflowTitle
                >{row.label}</span
              >
            </th>
            {#each row.cells as cell (cell.key)}
              <!-- One cell per funnel, the bar and its value, so every funnel
               takes the same share of the width. -->
              <td
                class:bx--viz-funnel-compare__cell={true}
                class:bx--viz-funnel-compare__cell--selected={cell.key ===
                  selectedKey}
                style:--bx-viz-pct={cell.pct}
                style:--bx-viz-color={cell.column.color}
              >
                <span class:bx--viz-funnel-compare__group={true}>
                  {#if cell.row && selectable}
                    <button
                      type="button"
                      class:bx--viz-funnel-compare__button={true}
                      tabindex={cell.index === tabStopIndex ? 0 : -1}
                      aria-pressed={cell.key === selectedKey}
                      aria-label="{cell.column
                        .label}, {row.label}: {formatValue(
                        cell.row.stats.value,
                      )}"
                      on:click={(event) => select(cell, event)}
                      on:mouseenter={() => dispatch("hover", detailOf(cell))}
                      on:mouseleave={() => dispatch("hover", null)}
                      on:focus={() => {
                        focusedIndex = cell.index;
                        dispatch("hover", detailOf(cell));
                      }}
                      on:blur={() => dispatch("hover", null)}
                    >
                      <span class:bx--viz-funnel-compare__bar={true}></span>
                    </button>
                  {:else}
                    <span
                      class:bx--viz-funnel-compare__track={true}
                      aria-hidden="true"
                    >
                      {#if cell.row}
                        <span class:bx--viz-funnel-compare__bar={true}></span>
                      {/if}
                    </span>
                  {/if}
                  <span class:bx--viz-funnel-compare__value={true}>
                    {#if cell.row}
                      <bdi>{formatValue(cell.row.stats.value)}</bdi>
                    {:else}
                      <span class:bx--visually-hidden={true}
                        >{headers.none}</span
                      >
                      <span aria-hidden="true">–</span>
                    {/if}
                  </span>
                </span>
              </td>
            {/each}
          </tr>
        {/each}
      {/if}
    </tbody>
    {#if rate === "overall" && ready}
      <tfoot>
        <tr class:bx--viz-funnel-compare__foot={true}>
          <th scope="row" class:bx--viz-funnel-compare__label={true}>
            {headers.overall}
          </th>
          {#each columns as column (column.id)}
            <td class:bx--viz-funnel-compare__cell={true}>
              <span class:bx--viz-funnel-compare__group={true}>
                <span class:bx--viz-funnel-compare__value={true}>
                  {#if column.stats.overallRate === null}
                    <span class:bx--visually-hidden={true}>{headers.none}</span>
                    <span aria-hidden="true">–</span>
                  {:else}
                    <bdi>{percent(column.stats.overallRate)}</bdi>
                  {/if}
                </span>
              </span>
            </td>
          {/each}
        </tr>
      </tfoot>
    {/if}
  </table>
</div>
