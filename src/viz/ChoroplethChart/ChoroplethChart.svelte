<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {(import("../utils/places.js").PlaceItem<T> & { feature: import("../utils/geo-path.js").GeoFeature }) | null} hover Fires when the pointer or a key moves to another region, and with `null` when it leaves.
   * @event {import("../utils/places.js").PlaceItem<T> & { feature: import("../utils/geo-path.js").GeoFeature; originalEvent: Event }} select Fires when a region is activated by click, Enter or Space. Requires `selectable`.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the map: GeoJSON features or a `FeatureCollection`, with polygons
   * in longitude and latitude. The library has no maps of its own. Features
   * with the same id are one region.
   * @type {import("../utils/geo-path.js").GeoInput}
   */
  export let features = [];

  /**
   * Specify the rows.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the region from a row: a property name or a function.
   * It is matched against the id of each feature.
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

  /**
   * Specify how to read the id of a feature. Defaults to its `id`, then its
   * `properties.id`, then its `properties.name`.
   * @type {((feature: import("../utils/geo-path.js").GeoFeature) => string | number) | undefined}
   */
  export let featureId = undefined;

  /**
   * Specify how to read the name of a feature. Defaults to its
   * `properties.name`, then its id.
   * @type {((feature: import("../utils/geo-path.js").GeoFeature) => string) | undefined}
   */
  export let featureLabel = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the height in pixels that the map can take. One as wide as its
   * place is lower.
   */
  export let height = 400;

  /**
   * Specify the projection. `"mercator"` keeps the shapes of regions.
   * `"equal-earth"` keeps their areas, which suits a map of the world.
   * `"equirectangular"` draws degrees as they are.
   * @type {"mercator" | "equirectangular" | "equal-earth"}
   */
  export let projection = "mercator";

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
  import ChartPlaces from "../Chart/ChartPlaces.svelte";
  import { fitPlane, projectFeatures } from "../utils/geo-path.js";

  const dispatch = createEventDispatcher();
  /** Around the map, for the line of a selected region at its edge. */
  const AROUND = 2;

  let measured = 0;
  let room = 0;

  $: idOf =
    featureId ??
    ((/** @type {import("../utils/geo-path.js").GeoFeature} */ feature) =>
      feature.id ?? feature.properties?.id ?? feature.properties?.name ?? "");
  $: labelOf =
    featureLabel ??
    ((/** @type {import("../utils/geo-path.js").GeoFeature} */ feature) =>
      String(feature.properties?.name ?? idOf(feature)));
  // The costly part, which a new width or a hover never does again.
  $: plane = projectFeatures(features, { idOf, projection });
  // A map has no reading order, so the keys go by name.
  $: order = plane.shapes
    .map(({ id, feature }, index) => ({
      id,
      label: labelOf(feature),
      feature,
      index,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  $: map = fitPlane(plane, {
    width: measured || 640,
    height: room || height,
    padding: AROUND,
  });
  $: shapeOf = (/** @type {number} */ index) => map.shapes[order[index].index];

  /** @param {number} index @param {import("../utils/places.js").Place<T>} place */
  function itemOf(index, { id, label, value: amount, rows }) {
    return { id, label, value: amount, rows, feature: order[index].feature };
  }
</script>

<ChartPlaces
  bind:ref
  bind:view
  bind:selected
  regions={order}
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
  {locale}
  empty={data.length === 0 || order.length === 0}
  width={measured || 640}
  height={order.length > 0 ? map.height : height}
  spotOf={shapeOf}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:hover={({ detail }) =>
    dispatch("hover", detail && itemOf(detail.index, detail.place))}
  on:select={({ detail: { index, place, originalEvent } }) =>
    dispatch("select", { ...itemOf(index, place), originalEvent })}
  let:places
  let:active
  let:setActive
  let:press
  let:hatch
>
  {#each places as place, index (place.id)}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <path
      class:bx--viz-map__region={true}
      class:bx--viz-map__region--pale={place.isPale}
      class:bx--viz-map__region--selectable={selectable}
      style:--bx-viz-color={place.color}
      style:fill={place.value === null ? hatch : undefined}
      d={shapeOf(index).path}
      on:mouseenter={() => setActive(index)}
      on:mouseleave={() => setActive(-1)}
      on:click={(event) => press(index, event)}
    />
  {/each}
  <!-- Over all regions, so a neighbor never covers a line. -->
  {#each places as place, index (place.id)}
    {#if place.value === null || place.isPale}
      <path
        class:bx--viz-map__line={true}
        class:bx--viz-map__line--pale={place.isPale}
        d={shapeOf(index).path}
      />
    {/if}
  {/each}
  {#each places as place, index (place.id)}
    {#if index === active || (selectable && place.id === selected)}
      <path class:bx--viz-map__halo={true} d={shapeOf(index).path} />
      <path
        class:bx--viz-map__mark={true}
        class:bx--viz-map__mark--selected={selectable && place.id === selected}
        d={shapeOf(index).path}
      />
    {/if}
  {/each}
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartPlaces>
