<script>
  /** @restProps {g} */

  /**
   * Specify the x value to mark. Unlike `ChartThreshold`, a marker never
   * grows the domain: outside it, nothing is drawn.
   * @type {number | Date}
   */
  export let x;

  /**
   * Specify a second x value to mark a span, such as an outage. The space
   * between `x` and `to` is shaded, with a rule at both ends.
   * @type {number | Date | undefined}
   */
  export let to = undefined;

  /**
   * Specify the label, drawn at the top of the rule, or beside the span. A
   * screen reader hears the label of a span with both its ends in the
   * chart's description.
   */
  export let label = "";

  /**
   * Specify the kind, which sets the color. Gray by default.
   * @type {"error" | "warning" | "success" | "info" | undefined}
   */
  export let kind = undefined;

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { placeMarkerLabels } from "./label-layout.js";
  import { placeSpanLabels, spanOf, withMark } from "./marker-span.js";

  const ROW = 14;

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, size, markers, spans, reserveMargin, describeLimit } =
    getContext(CHART_CONTEXT);

  /** @type {(() => void) | undefined} */
  let release;
  let reservedSide = "";
  let reservedPx = 0;
  /** This rule among the chart's markers. */
  const key = {};

  // The label sits outside the plot. Reserving rebuilds the scales, which
  // runs this again: only act on a change.
  /**
   * @param {boolean} needed
   * @param {boolean} horizontal
   * @param {number} rows
   */
  function reserve(needed, horizontal, rows) {
    const side = needed ? (horizontal ? "right" : "top") : "";
    const px = horizontal ? 32 : ROW * rows;
    if (side === reservedSide && px === reservedPx) return;
    release?.();
    release = side ? reserveMargin(side, px, "marker") : undefined;
    reservedSide = side;
    reservedPx = px;
  }

  /** @param {import("./context.js").ChartMarkerLabel | undefined} mine */
  function publish(mine) {
    const before = $markers.find((marker) => marker.key === key);
    if (before?.at !== mine?.at || before?.text !== mine?.text) {
      $markers = withMark($markers, key, mine);
    }
  }

  /** @param {import("./marker-span.js").SpanLabel | undefined} mine */
  function publishSpan(mine) {
    const before = $spans.find((other) => other.key === key);
    if (
      before?.start !== mine?.start ||
      before?.end !== mine?.end ||
      before?.text !== mine?.text
    ) {
      $spans = withMark($spans, key, mine);
    }
  }

  /** @type {(() => void) | undefined} */
  let undescribe;
  let described = "";

  /**
   * @param {string} name
   * @param {number | undefined} first
   * @param {number | undefined} last
   */
  function describe(name, first, last) {
    const next =
      name && first !== undefined ? JSON.stringify([name, first, last]) : "";
    if (next === described) return;
    described = next;
    undescribe?.();
    undescribe =
      name && first !== undefined
        ? describeLimit({
            label: name,
            from: first,
            to: last === first ? undefined : last,
            axis: "x",
          })
        : undefined;
  }

  $: isSpan = to !== undefined && to !== null;
  $: span = isSpan ? spanOf($scales, Number(x), Number(to)) : null;
  $: describe(label, span?.from, span?.to);

  $: reserve(
    Boolean(label) && !isSpan,
    $scales.horizontal,
    Math.max(1, layout.rows),
  );
  $: at = $scales.x.map(x);
  $: [low, high] = $scales.horizontal
    ? [$scales.plot.y0, $scales.plot.y1]
    : [$scales.plot.x0, $scales.plot.x1];
  $: inside =
    !isSpan && Number.isFinite(at) && at >= low - 0.5 && at <= high + 0.5;
  $: mine =
    inside && label && !$scales.horizontal
      ? { key, at, text: label }
      : undefined;
  $: layout = placeMarkerLabels(withMark($markers, key, mine), $size.width);
  $: publish(mine);
  $: place = layout.places.get(key);
  $: lift = place ? ROW * (layout.rows - 1 - place.row) : 0;

  // Clear of the rule before it, which runs up past this row.
  $: nudge = place?.row && place.anchor === "start" ? 3 : 0;

  $: rules = span
    ? [
        ...new Set([
          ...(span.startsBefore ? [] : [span.start]),
          ...(span.endsAfter ? [] : [span.end]),
        ]),
      ]
    : [at];
  $: mySpan = span
    ? { key, start: span.start, end: span.end, text: label }
    : undefined;
  $: publishSpan(mySpan);
  $: spanText = placeSpanLabels($scales, withMark($spans, key, mySpan)).get(
    key,
  );
  $: text =
    spanText ??
    ($scales.horizontal
      ? { x: $scales.plot.x1 + 4, y: at, anchor: "start", text: label }
      : {
          x: at + nudge,
          y: $scales.plot.y0 - 6 - lift,
          anchor: place?.anchor ?? "middle",
          text: label,
        });

  onMount(() => () => {
    release?.();
    undescribe?.();
    publish(undefined);
    publishSpan(undefined);
  });
</script>

{#if span || inside}
  <g
    class:bx--viz-marker={true}
    class:bx--viz-marker--error={kind === "error"}
    class:bx--viz-marker--warning={kind === "warning"}
    class:bx--viz-marker--success={kind === "success"}
    class:bx--viz-marker--info={kind === "info"}
    aria-hidden="true"
    {...$$restProps}
  >
    {#if span}
      <rect
        class:bx--viz-marker__span={true}
        x={$scales.horizontal ? $scales.plot.x0 : span.start}
        y={$scales.horizontal ? span.start : $scales.plot.y0}
        width={$scales.horizontal
          ? $scales.plot.x1 - $scales.plot.x0
          : span.end - span.start}
        height={$scales.horizontal
          ? span.end - span.start
          : $scales.plot.y1 - $scales.plot.y0}
      />
    {/if}
    {#each rules as rule (rule)}
      <line
        class:bx--viz-marker__line={true}
        x1={$scales.horizontal ? $scales.plot.x0 : rule}
        x2={$scales.horizontal ? $scales.plot.x1 : rule}
        y1={$scales.horizontal
          ? rule
          : $scales.plot.y0 - (place?.connects ? lift : 0)}
        y2={$scales.horizontal ? rule : $scales.plot.y1}
      />
    {/each}
    {#if text.text}
      <text
        class:bx--viz-marker__label={true}
        x={text.x}
        y={text.y}
        dy={$scales.horizontal && !span ? "0.32em" : undefined}
        text-anchor={text.anchor}
      >
        {text.text}
      </text>
    {/if}
  </g>
{/if}
