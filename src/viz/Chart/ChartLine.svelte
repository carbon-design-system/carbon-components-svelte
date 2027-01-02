<script>
  /** @restProps {g} */

  /**
   * Specify the curve. `"monotone"` is smooth and never overshoots the data.
   * @type {"linear" | "step" | "step-before" | "step-after" | "monotone"}
   */
  export let curve = "linear";

  /** Specify the stroke width in pixels */
  export let strokeWidth = 1.5;

  /**
   * Set to `true` to dash every line, or pass the series keys to dash.
   * Use it for projected or secondary series.
   * @type {boolean | ReadonlyArray<string | number>}
   */
  export let dashed = false;

  /**
   * Specify the x from which the line is projected. From there on it is
   * dashed, whatever `dashed` says, so a forecast reads as one.
   * @type {number | Date | undefined}
   */
  export let forecastFrom = undefined;

  /**
   * Specify when to draw a point on each datum: `"auto"` draws them while
   * the data is sparse enough that each has room, about 24 px, and shows
   * only the hovered one otherwise, so a line between samples never passes
   * for one. `"all"` falls back to `"hover"` for a series of more than 500
   * points.
   * @type {"none" | "hover" | "all" | "auto"}
   */
  export let points = "auto";

  /**
   * Set to `false` to draw every point of a long series.
   * By default a series is downsampled to about two points per pixel,
   * which keeps its shape and bounds the cost by the screen, not the data.
   */
  export let downsample = true;

  /**
   * Restrict the mark to these series keys.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /**
   * Specify labels along the line: the series name at its end, or every
   * value, each kept only where it does not collide. `"auto"` puts up to
   * four names at the ends where they fit, and leaves the rest to the
   * legend.
   * @type {"none" | "auto" | "end" | "all"}
   */
  export let labels = "none";

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { namesRoom, namesThatFit, placeNames } from "./end-names.js";
  import { labelWidth, placeLabels } from "./label-layout.js";
  import { buildLinePath, splitAt } from "./line-geometry.js";
  import { yScaleOf } from "./model.js";

  const LABEL_HEIGHT = 14;
  const LABEL_GAP = 4;

  const MAX_POINTS = 500;

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    size,
    hover,
    clip,
    emphasis,
    highlight,
    named,
    reserveMargin,
    useOrder,
  } = getContext(CHART_CONTEXT);
  const releaseOrder = useOrder();

  /** @type {(() => void) | undefined} */
  let releaseNames;

  /** @param {number} px */
  function reserveNames(px) {
    releaseNames?.();
    releaseNames = px > 0 ? reserveMargin("right", px) : undefined;
  }

  let naming = false;
  /**
   * @param {boolean} auto Whether the names stand in for a legend.
   * @param {boolean} on
   */
  function setNamed(auto, on) {
    if (auto || naming) named.set(auto && on);
    naming = auto;
  }

  onMount(() => () => {
    releaseOrder();
    reserveNames(0);
    setNamed(false, false);
  });

  // Highlighted lines paint last, over the gray ones.
  $: drawn = $groups
    .filter((group) => !group.hidden && (!series || series.includes(group.key)))
    .sort(
      (a, b) =>
        Number($highlight.includes(a.key)) - Number($highlight.includes(b.key)),
    );
  // Names at the ends need room beside the plot, as wide as the longest.
  $: nameKeys =
    labels === "auto"
      ? namesThatFit(
          drawn
            .filter((group) => group.ghost === undefined)
            .map((group) => group.key),
          $size.width,
          $highlight,
        )
      : drawn.map((group) => group.key);
  $: autoLabels = nameKeys.length > 0 ? "end" : "none";
  $: shown = labels === "auto" ? autoLabels : labels;
  $: setNamed(labels === "auto", shown === "end");
  $: namesWidth = shown === "end" ? namesRoom(nameKeys) : 0;
  $: reserveNames(namesWidth);
  $: budget = downsample
    ? Math.max(3, Math.round(($scales.plot.x1 - $scales.plot.x0) * 2))
    : undefined;
  $: cut =
    forecastFrom === undefined
      ? undefined
      : forecastFrom instanceof Date
        ? forecastFrom.getTime()
        : forecastFrom;
  // Depends on groups and scales only, so hover never rebuilds a path.
  $: paths = drawn.flatMap((group) => {
    const wantsDash =
      dashed === true ||
      (Array.isArray(dashed) && dashed.includes(group.key)) ||
      group.ghost !== undefined;
    /**
     * @param {typeof group} part
     * @param {string | number} key
     * @param {boolean} dash
     */
    const toPath = (part, key, dash) => ({
      key,
      series: group.ghost ?? group.key,
      color: group.color,
      dashed: dash,
      ghost: group.ghost !== undefined,
      d: buildLinePath(part, $scales, { curve, budget }),
    });
    if (cut === undefined) return [toPath(group, group.key, wantsDash)];
    const { before, after } = splitAt(group, cut);
    const out = [];
    if (before) out.push(toPath(before, group.key, wantsDash));
    if (after) {
      out.push(toPath(after, JSON.stringify([group.key, "forecast"]), true));
    }
    return out;
  });
  /** Pixels per datum under which `"auto"` stops drawing every point. */
  const ROOM_PER_POINT = 24;
  $: longest = drawn.reduce(
    (most, group) => Math.max(most, group.xs.length),
    0,
  );
  $: everyPoint =
    points === "all" ||
    (points === "auto" &&
      longest > 0 &&
      ($scales.plot.x1 - $scales.plot.x0) / longest >= ROOM_PER_POINT);
  $: dots = everyPoint
    ? drawn
        .filter((group) => group.xs.length <= MAX_POINTS)
        .flatMap((group) =>
          group.xs.map((value, index) => {
            const along = $scales.x.map(value);
            const across = yScaleOf($scales, group).map(group.ys[index]);
            return {
              key: `${group.key}:${index}`,
              color: group.color,
              x: $scales.horizontal ? across : along,
              y: $scales.horizontal ? along : across,
            };
          }),
        )
        .filter((point) => Number.isFinite(point.x + point.y))
    : [];
  // Every name has a place, moved up or down when lines end together.
  $: names =
    shown === "end"
      ? placeNames(
          drawn.flatMap((group) => {
            if (!nameKeys.includes(group.key)) return [];
            let last = group.xs.length - 1;
            const scale = yScaleOf($scales, group);
            while (last >= 0 && !Number.isFinite(scale.map(group.ys[last])))
              last--;
            if (last < 0) return [];
            return [
              {
                key: group.key,
                x: $scales.x.map(group.xs[last]),
                y: scale.map(group.ys[last]),
                color: group.color,
                strong: $highlight.includes(group.key),
              },
            ];
          }),
          $scales.plot,
        )
      : [];
  /**
   * Value labels sit over each point, and yield to a neighbor.
   * @param {typeof drawn} shownGroups
   * @param {typeof $scales} scale
   */
  function valueLabels(shownGroups, scale) {
    const boxes = [];
    for (const group of shownGroups) {
      if (group.xs.length > MAX_POINTS) continue;
      const y = yScaleOf(scale, group);
      const write = group.axis === "y2" ? scale.y2Format : scale.yFormat;
      for (let i = 0; i < group.xs.length; i++) {
        const py = y.map(group.ys[i]);
        if (!Number.isFinite(py)) continue;
        const text = write(group.ys[i]);
        const width = labelWidth(text);
        const px = scale.x.map(group.xs[i]);
        boxes.push({
          key: `${group.key}:${i}`,
          text,
          color: group.color,
          x: px - width / 2,
          y: py - LABEL_GAP - LABEL_HEIGHT - 2,
          width,
          height: LABEL_HEIGHT,
          alternatives: [{ x: px - width / 2, y: py + LABEL_GAP + 2 }],
        });
      }
    }
    const byKey = new Map(boxes.map((box) => [box.key, box]));
    return placeLabels(boxes, { bounds: scale.plot }).map((box) => ({
      ...box,
      text: byKey.get(box.key)?.text ?? "",
      color: byKey.get(box.key)?.color,
      strong: false,
    }));
  }
  $: labelBoxes = shown === "all" ? valueLabels(drawn, $scales) : names;
  $: hovered =
    points !== "none" && $hover
      ? $hover.points.filter(
          (point) =>
            Number.isFinite(point.py) &&
            (!series || series.includes(point.series)),
        )
      : [];
</script>

<g clip-path={$clip} class:bx--viz-line={true} {...$$restProps}>
  {#each paths as path (path.key)}
    <path
      class:bx--viz-line__path={true}
      class:bx--viz-line__path--dashed={path.dashed}
      class:bx--viz-line__path--ghost={path.ghost}
      class:bx--viz-line__path--dimmed={$emphasis !== null &&
        $emphasis !== path.series}
      d={path.d}
      stroke-width={strokeWidth}
      style:--bx-viz-color={path.color}
    />
  {/each}
  {#each dots as point (point.key)}
    <circle
      class:bx--viz-line__point={true}
      cx={point.x}
      cy={point.y}
      r="2.5"
      style:--bx-viz-color={point.color}
    />
  {/each}
  {#each hovered as point (point.series)}
    {@const px = $scales.x.map(point.x)}
    <circle
      class:bx--viz-line__point={true}
      class:bx--viz-line__point--hover={true}
      cx={$scales.horizontal ? point.py : px}
      cy={$scales.horizontal ? px : point.py}
      r="4"
      style:--bx-viz-color={point.color}
    />
  {/each}
</g>
<!-- Outside the clip, since names at the ends sit beside the plot. -->
{#each labelBoxes as box (box.key)}
  <text
    class:bx--viz-labels__label={true}
    class:bx--viz-labels__label--series={shown === "end"}
    class:bx--viz-labels__label--strong={box.strong}
    x={box.x}
    y={box.y + box.height - 3}
    style:--bx-viz-color={box.color}
  >
    {box.text}
  </text>
{/each}
