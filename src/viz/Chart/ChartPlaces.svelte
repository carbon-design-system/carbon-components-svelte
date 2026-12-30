<script>
  /**
   * @event {{ index: number; place: import("../utils/places.js").Place } | null} hover Fires when the pointer or a key moves to another region, and with `null` when it leaves.
   * @event {{ index: number; place: import("../utils/places.js").Place; originalEvent: Event }} select Fires when a region is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ width: number; height: number }} resize Fires with the width of the plot, and with the height a fullscreen chart leaves for it, or 0.
   */

  /**
   * @extendProps {"./ChartFrame.svelte"} ChartFrameProps
   */

  /**
   * What the default slot draws, in the order of the keys, with what a row
   * is matched against.
   * @type {ReadonlyArray<{ id: string; label: string }>}
   */
  export let regions = [];

  /** @type {ReadonlyArray<any>} */
  export let data = [];

  /** @type {string | ((row: any, index: number) => string | number)} */
  export let region;

  /** @type {string | ((row: any, index: number) => number | null | undefined)} */
  export let value;

  /**
   * Where the tooltip of a region stands when a key goes to it, in the
   * drawing.
   * @type {(index: number) => { x: number; top: number; bottom: number }}
   */
  export let spotOf = () => ({ x: 0, top: 0, bottom: 0 });

  /**
   * Finds the region a key goes to, for a map with its own way, or returns
   * `null`.
   * @type {(key: string, index: number) => number | null}
   */
  export let stepOf = () => null;

  /** @type {import("../utils/heat-grid.js").HeatPalette} */
  export let palette = "blue";

  /** @type {readonly [number, number] | undefined} */
  export let domain = undefined;

  /** @type {import("../utils/format-compact.js").NumberFormat | undefined} */
  export let format = undefined;

  /** @type {string | undefined} */
  export let locale = undefined;

  /** Whether to show the ramp below the drawing. */
  export let hasRamp = true;

  export let noValueText = "No data";

  export let selectable = false;

  /**
   * The id of the selected region.
   * @type {string | null}
   */
  export let selected = null;

  /** @type {{ region?: string; value?: string }} */
  export let headerLabels = {};

  /**
   * What a screen reader hears, or `false` for no summary.
   * @type {boolean | Partial<import("../utils/places.js").PlaceWords>}
   */
  export let words = true;

  /** @type {"chart" | "table"} */
  export let view = "chart";

  export let error = false;

  export let empty = false;

  export let errorText = "Could not load this chart";

  export let emptyText = "No data";

  /** @type {null | HTMLElement} */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { useId } from "../../utils/id-scope.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { rampKey } from "../utils/heat-grid.js";
  import { colorPlaces, describePlaces, PLACE_WORDS } from "../utils/places.js";
  import ChartFrame from "./ChartFrame.svelte";

  const dispatch = createEventDispatcher();
  /** From the middle of the pointer to the tooltip above or below it. */
  const REACH = 12;

  const hatchId = useId("viz-hatch");

  /** @type {string | null} */
  let activeId = null;
  /**
   * What the tooltip points at, in the plot.
   * @type {{ x: number; y: [number, number] } | null}
   */
  let spot = null;

  $: writeValue = resolveFormat(format, locale);
  $: write = (/** @type {number | null} */ amount) =>
    amount === null ? noValueText : writeValue(amount);
  // Depends on the data and the regions, so hover never sums the rows again.
  $: colored = colorPlaces(regions, data, {
    region: toAccessor(region),
    value: toAccessor(value),
    palette,
    domain,
  });
  $: places = colored.places.map((place) => ({
    ...place,
    amount: write(place.value),
  }));
  $: byName = [...places].sort((a, b) =>
    a.label.localeCompare(b.label, locale),
  );
  $: active = places.findIndex(({ id }) => id === activeId);
  $: hovered = places[active];
  $: said = { ...PLACE_WORDS, ...(typeof words === "object" && words) };
  $: described = describePlaces(places, write, said);
  $: stops = places.map(({ id, label, amount }) =>
    [
      `${label}: ${amount}`,
      ...(selectable && id === selected ? [said.selected] : []),
    ].join(", "),
  );
  $: headers = { region: "Region", value: "Value", ...headerLabels };
  $: columns = [headers.region, headers.value];

  /** @param {number} index */
  function setActive(index) {
    const place = places[index];
    const id = place?.id ?? null;
    if (id === activeId) return;
    activeId = id;
    dispatch("hover", place ? { index, place } : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function press(index, originalEvent) {
    if (!selectable) return;
    const place = places[index];
    selected = selected === place.id ? null : place.id;
    dispatch("select", { index, place, originalEvent });
  }

  /** @param {number} index */
  function goTo(index) {
    setActive(index);
    const svg = ref?.querySelector(".bx--viz-chart__svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const at = spotOf(index);
    pointAt(left + at.x, [top + at.top, top + at.bottom]);
  }

  /**
   * @param {number} x Of the window, as are the others.
   * @param {[number, number]} y
   */
  function pointAt(x, [top, bottom]) {
    const plot = ref?.querySelector(".bx--viz-chart__plot");
    if (!plot) return;
    const box = plot.getBoundingClientRect();
    spot = {
      x: (x - box.left) / (box.width || 1),
      y: [top - box.top, bottom - box.top],
    };
  }

  /** @param {KeyboardEvent} event */
  function onKey({ key }) {
    const next = active < 0 ? null : stepOf(key, active);
    if (next !== null) goTo(next);
    return next !== null;
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  {stops}
  {active}
  {onKey}
  {error}
  {empty}
  size={described.size}
  summary={words ? described.summary : ""}
  tip={hovered && spot
    ? {
        ...spot,
        title: "",
        rows: [
          {
            label: hovered.label,
            value: hovered.amount,
            color: hovered.color,
          },
        ],
      }
    : null}
  ramp={hasRamp
    ? {
        ...rampKey(colored.range, palette, writeValue),
        none: places.some((place) => place.value === null) ? noValueText : "",
      }
    : null}
  table={() => ({
    columns,
    rows: byName.map(({ id, label, amount }) => ({
      key: id,
      name: label,
      cells: [amount],
    })),
  })}
  read={() => ({
    columns,
    rows: byName.map((place) => [place.label, place.value]),
  })}
  {...$$restProps}
  on:resize
  on:step={({ detail: { index } }) => goTo(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    press(index, originalEvent)}
>
  <defs>
    <pattern
      id={hatchId}
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
      width="5"
      height="5"
    >
      <rect class:bx--viz-hatch__area={true} width="5" height="5" />
      <rect class:bx--viz-hatch__line={true} width="1" height="5" />
    </pattern>
  </defs>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    on:mousemove={({ clientX, clientY }) =>
      pointAt(clientX, [clientY - REACH, clientY + REACH])}
  >
    <slot {places} {active} {setActive} {press} hatch="url(#{hatchId})" />
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
