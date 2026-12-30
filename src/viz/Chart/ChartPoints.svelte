<script>
  /**
   * @template [T=any]
   */

  /** @restProps {g} */

  /** Specify the radius, in pixels, when there is no `size` */
  export let radius = 4;

  /**
   * Specify how to read a size from a datum, for a bubble chart: a key or a
   * function. The circle's area follows the value.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined> | undefined}
   */
  export let size = undefined;

  /**
   * Specify the smallest and largest radius, in pixels, when `size` is set.
   * @type {readonly [number, number]}
   */
  export let sizeRange = [4, 24];

  /**
   * Restrict the mark to these series keys.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /**
   * Specify how the points are drawn: as SVG elements, or as pixels on the
   * chart's canvas for tens of thousands of points. Hover, the keyboard,
   * and the tooltip work the same either way; only the hovered and the
   * selected points are elements when painting.
   * @type {"svg" | "canvas"}
   */
  export let renderer = "svg";

  /**
   * Specify whether to label the points: `"auto"` keeps the labels that
   * do not collide, `"all"` draws every one. A chart of more than 300 points
   * has no labels.
   * @type {"none" | "auto" | "all"}
   */
  export let labels = "none";

  /**
   * Specify how to read a point's label from its datum: a key or a function.
   * Defaults to the formatted y value.
   * @type {import("../utils/accessor.js").Accessor<T, string | number> | undefined}
   */
  export let label = undefined;

  /**
   * Specify a symbol per series, so series tell apart without color:
   * `"auto"` cycles circle, square, triangle, diamond, cross, star in
   * series order, or a map names one per series.
   * @type {"auto" | Partial<Record<string, import("./shapes.js").Symbol>> | undefined}
   */
  export let symbol = undefined;

  import { getContext, onMount } from "svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { CHART_CONTEXT } from "./context.js";
  import { labelWidth, placeLabels } from "./label-layout.js";
  import { datumAt, pickGroups } from "./model.js";
  import { buildPoints, paintPoints } from "./point-geometry.js";
  import { assignShapes, symbolPath, SYMBOLS } from "./shapes.js";

  const LABEL_HEIGHT = 14;
  const LABEL_GAP = 3;
  const MAX_LABELS = 300;

  /** @type {import("./context.js").ChartContext<T>} */
  const {
    groups,
    scales,
    hover,
    usePointHover,
    clip,
    canvas,
    reserveMargin,
    selectedKeys,
    emphasis,
    highlight,
    setShapes,
    written: writtenTexts,
  } = getContext(CHART_CONTEXT);

  // Points rarely share an x, so hover follows the nearest point instead.
  const releaseHover = usePointHover();

  /** @type {(() => void) | undefined} */
  let unregister;
  /** What the painter draws, read at paint time. */
  let painted = {
    circles: /** @type {import("./point-geometry.js").PointCircle[]} */ ([]),
    shapeOf:
      /** @type {(key: string | number) => import("./shapes.js").Symbol} */ (
        () => "circle"
      ),
    plot: /** @type {import("./model.js").ChartScales["plot"] | null} */ (null),
  };

  /** @param {boolean} on */
  function usePainter(on) {
    if (on === Boolean(unregister)) return;
    unregister?.();
    unregister = on
      ? canvas.register({
          dimOnHover: true,
          draw: (context, paint) => {
            const { circles, shapeOf, plot } = painted;
            if (plot) {
              context.beginPath();
              context.rect(
                plot.x0,
                plot.y0,
                plot.x1 - plot.x0,
                plot.y1 - plot.y0,
              );
              context.clip();
            }
            paintPoints(context, circles, paint.resolve, shapeOf);
          },
        })
      : undefined;
  }

  /** @param {typeof painted} next */
  function paint(next) {
    painted = next;
    if (unregister) canvas.invalidate();
  }

  /** @type {(() => void) | undefined} */
  let releaseMargin;
  let reservedTop = 0;

  // The largest circle may lie on the top gridline. Reserving rebuilds the
  // scales: only act on a change.
  /** @param {number} px */
  function reserveTop(px) {
    if (px === reservedTop) return;
    reservedTop = px;
    releaseMargin?.();
    releaseMargin = px > 0 ? reserveMargin("top", px, "points") : undefined;
  }

  onMount(() => () => {
    releaseHover();
    releaseMargin?.();
    unregister?.();
  });

  $: reserveTop(size === undefined ? 0 : Math.max(0, sizeRange[1] - 8));
  // Highlighted points paint last, over the gray ones.
  $: mine = [...pickGroups($groups, series)].sort(
    (a, b) =>
      Number($highlight.includes(a.key)) - Number($highlight.includes(b.key)),
  );
  // Depends on groups and scales only, so hover never rebuilds a circle.
  $: circles = buildPoints(mine, $scales, {
    radius,
    size: size === undefined ? undefined : toAccessor(size),
    sizeRange,
  });
  $: symbols = assignShapes(
    $groups.map((group) => group.key),
    symbol,
    SYMBOLS,
  );
  $: setShapes(symbols, "symbol");
  $: shapeOf = (/** @type {string | number} */ key) =>
    symbols.get(key) ?? "circle";
  $: painting = renderer === "canvas";
  $: usePainter(painting);
  $: paint({ circles, shapeOf, plot: $clip ? $scales.plot : null });

  // The hovered point's key, as the circles are keyed: by what identifies
  // the row, not its index.
  $: hovered = $hover?.points[0];
  $: active = hovered
    ? `${hovered.series}:${
        $groups.find((group) => group.key === hovered?.series)?.keys[
          hovered.index
        ] ?? hovered.index
      }`
    : null;
  $: drawn = painting
    ? circles.filter(
        (circle) => circle.key === active || $selectedKeys.has(circle.key),
      )
    : circles;

  /**
   * A label beside its point: to the right first, then left, above and below,
   * and past a corner for a point in a corner of the plot.
   * @param {typeof circles} points
   * @param {typeof mine} current
   * @param {typeof $scales} scale
   * @param {typeof label} accessor
   * @param {boolean} sparse Drop the labels that would overlap.
   * @param {typeof $writtenTexts} texts
   */
  function layoutLabels(points, current, scale, accessor, sparse, texts) {
    const read = accessor === undefined ? undefined : toAccessor(accessor);
    const byKey = new Map(current.map((group) => [group.key, group]));
    const boxes = points.map((circle) => {
      const group = byKey.get(circle.series);
      const datum = group && datumAt(group, circle.index);
      const write = group?.axis === "y2" ? scale.y2Format : scale.yFormat;
      const text =
        read && datum !== undefined
          ? String(read(datum, circle.index))
          : write(group?.ys[circle.index] ?? Number.NaN);
      const width = labelWidth(text);
      const middle = circle.cy - LABEL_HEIGHT / 2;
      const centered = circle.cx - width / 2;
      const away = circle.r + LABEL_GAP;
      return {
        key: circle.key,
        text,
        x: circle.cx + away,
        y: middle,
        width,
        height: LABEL_HEIGHT,
        alternatives: [
          { x: circle.cx - away - width, y: middle },
          { x: centered, y: circle.cy - away - LABEL_HEIGHT },
          { x: centered, y: circle.cy + away },
          { x: circle.cx, y: circle.cy - away - LABEL_HEIGHT },
          { x: circle.cx - width, y: circle.cy - away - LABEL_HEIGHT },
          { x: circle.cx, y: circle.cy + away },
          { x: circle.cx - width, y: circle.cy + away },
        ],
      };
    });
    if (!sparse) return boxes;
    const written = new Map(boxes.map((box) => [box.key, box.text]));
    const taken = points.map(({ cx, cy, r }) => ({
      x: cx - r,
      y: cy - r,
      width: r * 2,
      height: r * 2,
    }));
    return placeLabels(boxes, {
      bounds: scale.plot,
      avoid: [...taken, ...texts],
    }).map((box) => ({
      ...box,
      text: written.get(box.key) ?? "",
    }));
  }
  $: labelBoxes =
    labels === "none" || circles.length > MAX_LABELS
      ? []
      : layoutLabels(
          circles,
          mine,
          $scales,
          label,
          labels === "auto",
          $writtenTexts,
        );
</script>

<g clip-path={$clip} class:bx--viz-points={true} {...$$restProps}>
  {#each drawn as circle (circle.key)}
    {@const shape = shapeOf(circle.series)}
    {@const dimmed =
      (active !== null && circle.key !== active) ||
      ($emphasis !== null && $emphasis !== circle.series)}
    {#if shape === "circle"}
      <circle
        class:bx--viz-points__point={true}
        class:bx--viz-points__point--active={circle.key === active}
        class:bx--viz-points__point--selected={$selectedKeys.has(circle.key)}
        class:bx--viz-points__point--dimmed={dimmed}
        cx={circle.cx}
        cy={circle.cy}
        r={circle.r}
        style:--bx-viz-color={circle.color}
      />
    {:else}
      <path
        class:bx--viz-points__point={true}
        class:bx--viz-points__point--active={circle.key === active}
        class:bx--viz-points__point--selected={$selectedKeys.has(circle.key)}
        class:bx--viz-points__point--dimmed={dimmed}
        d={symbolPath(shape, circle.r)}
        transform="translate({circle.cx} {circle.cy})"
        style:--bx-viz-color={circle.color}
      />
    {/if}
  {/each}
  {#each labelBoxes as box (box.key)}
    <text
      class:bx--viz-labels__label={true}
      x={box.x}
      y={box.y + box.height - 3}
    >
      {box.text}
    </text>
  {/each}
</g>
