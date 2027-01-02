<script>
  /**
   * @event {{ index: number; place: import("../utils/places.js").Place & { point?: import("../utils/map-points.js").MapPoint } } | null} hover Fires when the pointer or a key moves to another region or point, and with `null` when it leaves.
   * @event {{ index: number; place: import("../utils/places.js").Place & { point?: import("../utils/map-points.js").MapPoint }; originalEvent: Event }} select Fires when a region or a point is activated by click, Enter or Space. Requires `selectable`.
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

  /** Set to `true` for regions that are only what the points stand on. */
  export let isPlain = false;

  /**
   * The points over the regions, in the order of the keys, which come to them
   * after the last region. The default slot draws them.
   * @type {ReadonlyArray<import("../utils/map-points.js").MapMark>}
   */
  export let points = [];

  /** What the values of the points are. */
  export let pointsLabel = "Points";

  /** @type {import("../utils/format-compact.js").NumberFormat | undefined} */
  export let pointFormat = undefined;

  /**
   * The id of the selected point.
   * @type {string | null}
   */
  export let selectedPoint = null;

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
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { rampKey } from "../utils/heat-grid.js";
  import { pointRange } from "../utils/map-points.js";
  import { colorPlaces, describePlaces, PLACE_WORDS } from "../utils/places.js";
  import { plotSpot, pointerTip } from "../utils/pointer-tip.js";
  import ChartFrame from "./ChartFrame.svelte";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  const hatchId = useId("viz-hatch");

  /** In the table, for a value that a row can't have. */
  const NONE = "\u2013";

  /**
   * The id of a region, or the key of a point.
   * @type {string | number | null}
   */
  let activeKey = null;
  /**
   * What the tooltip points at, in the plot.
   * @type {{ x: number; y: [number, number] } | null}
   */
  let spot = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: writeValue = resolveFormat(format, effectiveLocale);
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
    key: place.id,
    amount: write(place.value),
  }));
  $: byName = [...places].sort((a, b) =>
    a.label.localeCompare(b.label, effectiveLocale),
  );
  $: writePoint = resolveFormat(pointFormat, effectiveLocale);
  $: marks = points.map((mark) => ({
    ...mark,
    amount: mark.value === null ? "" : writePoint(mark.value),
  }));
  $: drawn = marks.filter((mark) => mark.isOnMap);
  $: sizes = [...new Set(pointRange(drawn) ?? [])].map((size) => ({
    label: writePoint(size),
    r: drawn.find((mark) => mark.value === size)?.r ?? 0,
  }));
  // Different values in one size have nothing to tell apart.
  $: sizeSteps = sizes.length === 2 && sizes[0].r === sizes[1].r ? [] : sizes;
  $: targets = [...(isPlain ? [] : places), ...drawn];
  $: firstMark = targets.length - drawn.length;
  $: active = targets.findIndex(({ key }) => key === activeKey);
  $: hovered = targets[active];
  $: isMark = active >= firstMark;
  $: said = { ...PLACE_WORDS, ...(typeof words === "object" && words) };
  $: described = isPlain
    ? describePlaces(
        drawn,
        (amount) => writePoint(Number(amount)),
        {
          ...said,
          size: (count, _known, locale) => said.points(count, locale),
        },
        effectiveLocale,
      )
    : describePlaces(
        places,
        write,
        {
          ...said,
          size: (count, known, locale) =>
            [
              said.size(count, known, locale),
              ...(drawn.length > 0 ? [said.points(drawn.length, locale)] : []),
            ].join(" "),
        },
        effectiveLocale,
      );
  $: stops = targets.map(({ id, label, amount }, index) =>
    [
      amount ? `${label}: ${amount}` : label,
      ...(selectable && id === (index < firstMark ? selected : selectedPoint)
        ? [said.selected]
        : []),
    ].join(", "),
  );
  $: headers = {
    region: points.length > 0 ? "Place" : "Region",
    value: "Value",
    ...headerLabels,
  };
  $: columns = [
    headers.region,
    ...(isPlain ? [] : [headers.value]),
    ...(points.length > 0 ? [pointsLabel] : []),
  ];

  /** @param {number} index */
  function setActive(index) {
    const place = targets[index];
    const key = place?.key ?? null;
    if (key === activeKey) return;
    activeKey = key;
    dispatch("hover", place ? { index, place } : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function press(index, originalEvent) {
    if (!selectable) return;
    const place = targets[index];
    const isRegion = index < firstMark;
    const isSelected = place.id === (isRegion ? selected : selectedPoint);
    selected = isRegion && !isSelected ? place.id : null;
    selectedPoint = isRegion || isSelected ? null : place.id;
    dispatch("select", { index, place, originalEvent });
  }

  /** @param {number} index */
  function goTo(index) {
    setActive(index);
    const svg = ref?.querySelector(".bx--viz-chart__svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const mark = drawn[index - firstMark];
    const at = mark
      ? { x: mark.x, top: mark.y - mark.r, bottom: mark.y + mark.r }
      : spotOf(index);
    spot = plotSpot(svg, left + at.x, [top + at.top, top + at.bottom]);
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
        title: isMark ? hovered.label : "",
        rows: hovered.amount
          ? [
              {
                label: isMark ? pointsLabel : hovered.label,
                value: hovered.amount,
                color: hovered.color,
              },
            ]
          : [],
      }
    : null}
  sizes={hasRamp && drawn.length > 0
    ? { label: pointsLabel, r: drawn[0].r, steps: sizeSteps }
    : null}
  ramp={hasRamp && !isPlain
    ? {
        ...rampKey(colored.range, palette, writeValue),
        none: places.some((place) => place.value === null) ? noValueText : "",
      }
    : null}
  table={() => ({
    columns,
    rows: [
      ...(isPlain ? [] : byName).map(({ id, label, amount }) => ({
        key: id,
        name: label,
        cells: [amount, ...(points.length > 0 ? [NONE] : [])],
      })),
      ...marks.map(({ key, label, amount }) => ({
        key: `${key} ${label}`,
        name: label,
        cells: [...(isPlain ? [] : [NONE]), amount || NONE],
      })),
    ],
  })}
  read={() => ({
    columns,
    rows: [
      ...(isPlain ? [] : byName).map((place) => [
        place.label,
        place.value,
        ...(points.length > 0 ? [null] : []),
      ]),
      ...points.map((point) => [
        point.label,
        ...(isPlain ? [] : [null]),
        point.value,
      ]),
    ],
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
  <g on:mousemove={(event) => (spot = pointerTip(event))}>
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
