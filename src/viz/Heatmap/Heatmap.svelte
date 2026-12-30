<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ cell: import("../utils/heat-grid.js").HeatCell<T>; originalEvent: Event }} select Fires when a cell is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{ cell: import("../utils/heat-grid.js").HeatCell<T>; formattedValue: string }} cell - What a cell says. It is only in view with `cellLabels`.
   * @slot {{ column: string }} column - The head of a column, such as an avatar or a link. Shows its name by default.
   * @slot {{ row: string }} row - The head of a row. Shows its name by default.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows. Rows that land on the same cell are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the column from a row: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let x;

  /**
   * Specify how to read the row from a row of data: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let y;

  /**
   * Specify how to read the value from a row: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let value;

  /**
   * Specify the columns and their order. Defaults to the order of the rows.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let xOrder = undefined;

  /**
   * Specify the rows and their order. Defaults to the order of the data.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let yOrder = undefined;

  /** Specify the title, shown as the table caption */
  export let title = "";

  /** Specify the header of the first column, which names the rows */
  export let rowHeader = "";

  /**
   * Specify the palette: a sequential hue, or a diverging palette, which is
   * centered on the middle of the domain.
   * @type {import("../utils/heat-grid.js").HeatPalette}
   */
  export let palette = "blue";

  /**
   * Specify the values at the ends of the ramp.
   * Defaults to the extent of the cell values. A diverging palette with
   * values on both sides of zero gets as much on each side.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify what shows the value: the color of the cell, or the area of a
   * circle in one color, which also reads in gray. Circles need values from
   * zero up.
   * @type {"cell" | "circle"}
   */
  export let shape = "cell";

  /** Set to `true` to write each value in its cell. A circle has no label. */
  export let cellLabels = false;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `false` to hide the legend */
  export let legend = true;

  /**
   * Specify the height of a cell.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make cells selectable */
  export let selectable = false;

  /**
   * Specify the selected cell.
   * @type {{ row: string; column: string } | null}
   */
  export let selected = null;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `data` */
  export let emptyText = "No data";

  /** Specify the assistive text for a cell without a value */
  export let noValueText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { buildHeatGrid, heatColor, isPale } from "../utils/heat-grid.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { scrollRegion } from "../utils/scroll-region.js";

  const LEGEND_STEPS = [0, 0.25, 0.5, 0.75, 1];

  const dispatch = createEventDispatcher();

  let focused = "";

  $: xOf = toAccessor(x);
  $: yOf = toAccessor(y);
  $: valueOf = toAccessor(value);
  $: grid = buildHeatGrid(data, {
    x: xOf,
    y: yOf,
    value: valueOf,
    xOrder,
    yOrder,
    domain,
    palette,
  });
  $: formatValue = resolveFormat(format, locale);
  $: labeled = cellLabels && shape === "cell";
  $: ready = !loading && !error && data.length > 0;
  $: cells = grid.rows.flatMap((row) =>
    row.cells.flatMap((cell) => (cell ? [cell] : [])),
  );
  // Each column keeps room for its widest header, and for its widest value
  // when values are drawn, so a number or a date is never cut. Past that,
  // the table scrolls.
  $: columnChars = longest([
    ...grid.columns,
    ...(labeled ? cells.map((cell) => formatValue(cell.value)) : []),
  ]);
  $: rowChars = longest([rowHeader, ...grid.rows.map((row) => row.key)]);
  $: ramp = LEGEND_STEPS.map((t) => ({
    t,
    color: heatColor(
      grid.domain[0] + (grid.domain[1] - grid.domain[0]) * t,
      grid.domain,
      palette,
    ).color,
  }));
  $: stops = cells.map(keyOf);
  $: tabStopIndex = Math.max(stops.indexOf(focused), 0);
  $: selectedKey = selectable && selected ? keyOf(selected) : null;

  /** @param {ReadonlyArray<string>} texts */
  function longest(texts) {
    return texts.reduce((most, text) => Math.max(most, text.length), 1);
  }

  /** @param {{ row: string; column: string }} cell */
  function keyOf({ row, column }) {
    return JSON.stringify([row, column]);
  }

  /**
   * The side of the circle, as a part of the cell: its area follows the value.
   * @param {number} amount
   * @param {number} largest
   */
  function partOf(amount, largest) {
    return largest > 0 ? Math.sqrt(Math.min(amount / largest, 1)) : 0;
  }

  /** @param {number} index */
  function moveTo(index) {
    focused = stops[index];
  }

  /**
   * @param {import("../utils/heat-grid.js").HeatCell<T>} cell
   * @param {Event} originalEvent
   */
  function select(cell, originalEvent) {
    const key = keyOf(cell);
    selected =
      key === selectedKey ? null : { row: cell.row, column: cell.column };
    focused = key;
    dispatch("select", { cell, originalEvent });
  }
</script>

<figure
  bind:this={ref}
  class:bx--viz-heatmap={true}
  class:bx--viz-heatmap--sm={size === "sm"}
  class:bx--viz-heatmap--lg={size === "lg"}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if ready}
    <div
      class:bx--viz-heatmap__scroll={true}
      use:scrollRegion={{ enabled: !selectable, label: title }}
    >
      <table
        class:bx--viz-heatmap__table={true}
        class:bx--viz-heatmap__table--heads={$$slots.column || $$slots.row}
        style:--bx-viz-columns={grid.columns.length}
        style:--bx-viz-column-chars={columnChars}
        style:--bx-viz-row-chars={rowChars}
        use:rovingButtons={{
          enabled: selectable,
          selector: ".bx--viz-heatmap__button",
          orientation: "grid",
          getActiveIndex: () => tabStopIndex,
          onMove: moveTo,
        }}
      >
        {#if title}
          <caption class:bx--viz-chart__title={true}>{title}</caption>
        {/if}
        <thead>
          <tr>
            {#if rowHeader}
              <th scope="col" class:bx--viz-heatmap__row={true}>{rowHeader}</th>
            {:else}
              <td class:bx--viz-heatmap__row={true}></td>
            {/if}
            {#each grid.columns as column (column)}
              <th
                scope="col"
                class:bx--viz-heatmap__column={true}
                aria-label={$$slots.column ? column : undefined}
                ><slot name="column" {column}>{column}</slot></th
              >
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each grid.rows as row (row.key)}
            <tr>
              <th
                scope="row"
                class:bx--viz-heatmap__row={true}
                aria-label={$$slots.row ? row.key : undefined}
                use:overflowTitle
              >
                <slot name="row" row={row.key}>{row.key}</slot>
              </th>
              {#each row.cells as cell, c (grid.columns[c])}
                {#if cell}
                  {@const formattedValue = formatValue(cell.value)}
                  {@const key = keyOf(cell)}
                  <!-- Without labels, the pointer reads a value from the title. -->
                  <td
                    class:bx--viz-heatmap__cell={true}
                    class:bx--viz-heatmap__cell--circle={shape === "circle"}
                    class:bx--viz-heatmap__cell--pale={shape === "cell" &&
                      isPale(cell.value, grid.domain, palette)}
                    class:bx--viz-heatmap__cell--selected={key === selectedKey}
                    style:--bx-viz-color={cell.color}
                    style:--bx-viz-on-color={cell.textColor}
                    title={labeled ? undefined : formattedValue}
                  >
                    {#if shape === "circle" && cell.value > 0}
                      <span
                        class:bx--viz-heatmap__circle={true}
                        style:--bx-viz-part={partOf(
                          cell.value,
                          grid.domain[1],
                        ).toFixed(3)}
                      ></span>
                    {/if}
                    {#if selectable}
                      <button
                        type="button"
                        class:bx--viz-heatmap__button={true}
                        tabindex={key === stops[tabStopIndex] ? 0 : -1}
                        aria-pressed={key === selectedKey}
                        aria-label="{row.key}, {cell.column}: {formattedValue}"
                        on:click={(event) => select(cell, event)}
                        on:focus={() => (focused = key)}
                      >
                        {#if labeled}
                          <slot name="cell" {cell} {formattedValue}>
                            <bdi>{formattedValue}</bdi>
                          </slot>
                        {/if}
                      </button>
                    {:else}
                      <span class:bx--visually-hidden={!labeled}>
                        <slot name="cell" {cell} {formattedValue}>
                          <bdi>{formattedValue}</bdi>
                        </slot>
                      </span>
                    {/if}
                  </td>
                {:else}
                  <td
                    class:bx--viz-heatmap__cell={true}
                    class:bx--viz-heatmap__cell--empty={true}
                  >
                    <span class:bx--visually-hidden={true}>{noValueText}</span>
                  </td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    {#if legend && shape === "cell"}
      <div class:bx--viz-heatmap__legend={true} aria-hidden="true">
        <bdi>{formatValue(grid.domain[0])}</bdi>
        <span class:bx--viz-heatmap__ramp={true}>
          {#each ramp as { t, color } (t)}
            <span style:--bx-viz-color={color}></span>
          {/each}
        </span>
        <bdi>{formatValue(grid.domain[1])}</bdi>
      </div>
    {/if}
  {:else}
    {#if title}
      <figcaption class:bx--viz-chart__title={true}>{title}</figcaption>
    {/if}
    {#if loading}
      <div
        class:bx--viz-heatmap__box={true}
        class:bx--skeleton__placeholder={true}
      ></div>
    {:else if error}
      <div
        class:bx--viz-heatmap__box={true}
        class:bx--viz-state={true}
        class:bx--viz-state--error={true}
      >
        <slot name="error">{errorText}</slot>
      </div>
    {:else}
      <div class:bx--viz-heatmap__box={true} class:bx--viz-state={true}>
        <slot name="empty">{emptyText}</slot>
      </div>
    {/if}
  {/if}
</figure>
