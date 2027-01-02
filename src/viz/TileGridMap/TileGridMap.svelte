<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("../utils/places.js").PlaceItem<T> | null} hover Fires when the pointer or a key moves to another region, and with `null` when it leaves.
   * @event {import("../utils/places.js").PlaceItem<T> & { originalEvent: Event }} select Fires when a region is activated by click, Enter or Space. Requires `selectable`.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify where the regions stand: the name of a layout, or tiles of your
   * own. A tile shows its `id`, and its `row` and `column` start at 0.
   * @type {import("../utils/tile-grid.js").TileLayout | ReadonlyArray<import("../utils/tile-grid.js").Tile>}
   */
  export let layout = "us-states";

  /**
   * Specify the rows.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the region from a row: a property name or a function.
   * It is matched against the id of each tile, such as `"CA"` or `"FR"`.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let region;

  /**
   * Specify how to read the value from a row: a property name or a function.
   * Rows of the same region are summed. A region without a value has an
   * outline and no color.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the palette: a sequential hue, or a diverging palette, which is
   * centered on the middle of the domain.
   * @type {import("../utils/heat-grid.js").HeatPalette}
   */
  export let palette = "blue";

  /**
   * Specify the values at the ends of the ramp. Defaults to the lowest and
   * the highest region. A diverging palette with values on both sides of zero
   * gets as much on each side.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `false` to hide the legend */
  export let legend = true;

  /** Set to `true` to make regions selectable */
  export let selectable = false;

  /**
   * Specify the id of the selected region.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Override the headers of the table and of the CSV file.
   * @type {{ region?: string; value?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/places.js").PlaceWords>}
   */
  export let summary = true;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /** Specify what a region without a value says */
  export let noValueText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartPlaces from "../Chart/ChartPlaces.svelte";
  import { fitLabel, labelWidth } from "../Chart/label-layout.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { resolveTiles, stepInColumn } from "../utils/tile-grid.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const GAP = 2;
  /** From tile to tile. A larger one says no more. */
  const LARGEST = 72;
  /** From here on a tile has room for its value too. */
  const TWO_LINES = 52;
  const LINE_HEIGHT = 16;
  /** On both sides of a value or of a name that is cut. */
  const AROUND = 8;
  /** @type {Record<string, 1 | -1>} */
  const VERTICAL = { ArrowUp: -1, ArrowDown: 1 };

  let measured = 0;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: grid = resolveTiles(layout);
  // Whole pixels, so every gap is as wide as the next one.
  $: pitch = Math.min(
    LARGEST,
    Math.max(
      GAP + 1,
      Math.floor(((measured || 640) + GAP) / Math.max(1, grid.columns)),
    ),
  );
  $: side = pitch - GAP;
  // All or none, so a missing one never looks like a region without a value.
  $: hasAmounts = (
    /** @type {ReadonlyArray<{ value: number | null; amount: string }>} */ places,
  ) =>
    pitch >= TWO_LINES &&
    places.every(
      ({ value: sum, amount }) =>
        sum === null || widthOf(amount) <= side - AROUND,
    );

  // A code can take the whole tile.
  $: codeOf = (/** @type {string} */ id) =>
    widthOf(id) <= side ? id : fitLabel(id, side - AROUND, widthOf);

  /** @param {import("../utils/places.js").Place<T>} place */
  function itemOf({ id, label, value: amount, rows }) {
    return { id, label, value: amount, rows };
  }
</script>

<ChartPlaces
  bind:ref
  bind:view
  bind:selected
  regions={grid.tiles}
  {data}
  {region}
  {value}
  {title}
  {subtitle}
  {palette}
  {domain}
  {format}
  hasRamp={legend}
  {selectable}
  {toolbar}
  {headerLabels}
  words={summary}
  {loading}
  {error}
  {errorText}
  {emptyText}
  {noValueText}
  locale={effectiveLocale}
  empty={data.length === 0 || grid.tiles.length === 0}
  scrolls
  width={Math.max(1, grid.columns * pitch - GAP)}
  height={Math.max(1, grid.rows * pitch - GAP)}
  spotOf={(index) => {
    const { row, column } = grid.tiles[index];
    return {
      x: column * pitch + side / 2,
      top: row * pitch,
      bottom: row * pitch + side,
    };
  }}
  stepOf={(key, index) =>
    VERTICAL[key] ? stepInColumn(grid.tiles, index, VERTICAL[key]) : null}
  {...$$restProps}
  on:resize={({ detail }) => {
    measured = detail.width;
  }}
  on:hover={({ detail }) => dispatch("hover", detail && itemOf(detail.place))}
  on:select={({ detail: { place, originalEvent } }) =>
    dispatch("select", { ...itemOf(place), originalEvent })}
  let:places
  let:active
  let:setActive
  let:press
  let:hatch
>
  {@const withAmounts = hasAmounts(places)}
  <text
    class:bx--viz-tile__text={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  {#each places as place, index (place.id)}
    {@const { row, column } = grid.tiles[index]}
    {@const isSelected = selectable && place.id === selected}
    {@const hasAmount = withAmounts && place.value !== null}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      class:bx--viz-tile={true}
      class:bx--viz-tile--empty={place.value === null}
      class:bx--viz-tile--pale={place.isPale}
      class:bx--viz-tile--selectable={selectable}
      class:bx--viz-tile--selected={isSelected}
      style:--bx-viz-color={place.color}
      style:--bx-viz-on-color={place.textColor}
      transform="translate({column * pitch} {row * pitch})"
      on:mouseenter={() => setActive(index)}
      on:mouseleave={() => setActive(-1)}
      on:click={(event) => press(index, event)}
    >
      <rect
        class:bx--viz-tile__area={true}
        style:fill={place.value === null ? hatch : undefined}
        width={side}
        height={side}
      />
      {#if place.value === null || place.isPale}
        <rect
          class:bx--viz-tile__line={true}
          x="0.5"
          y="0.5"
          width={side - 1}
          height={side - 1}
        />
      {/if}
      {#if isSelected || index === active}
        {@const line = isSelected ? 2 : 1}
        <rect
          class:bx--viz-tile__halo={true}
          x={line + 0.5}
          y={line + 0.5}
          width={side - 2 * line - 1}
          height={side - 2 * line - 1}
        />
        <rect
          class:bx--viz-tile__mark={true}
          x={line / 2}
          y={line / 2}
          width={side - line}
          height={side - line}
          stroke-width={line}
        />
      {/if}
      {#if side >= LINE_HEIGHT}
        <text
          class:bx--viz-tile__text={true}
          x={side / 2}
          y={side / 2 - (hasAmount ? LINE_HEIGHT / 2 : 0)}
          dy="0.32em"
          text-anchor="middle">{codeOf(place.id)}</text
        >
        {#if hasAmount}
          <text
            class:bx--viz-tile__text={true}
            x={side / 2}
            y={side / 2 + LINE_HEIGHT / 2}
            dy="0.32em"
            text-anchor="middle">{place.amount}</text
          >
        {/if}
      {/if}
    </g>
  {/each}
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartPlaces>
