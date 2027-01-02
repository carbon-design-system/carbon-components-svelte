<script>
  /** @restProps {g} */

  /**
   * Specify how series share a slot.
   * `"normalized"` expects the chart's `yDomain` to be `[0, 1]`.
   * @type {"grouped" | "stacked" | "normalized"}
   */
  export let mode = "grouped";

  /** Specify the gap between slots, as a fraction of the slot */
  export let padding = 0.2;

  /** Specify the widest a bar may grow, in pixels */
  export let maxBarWidth = 48;

  /**
   * Specify the series to draw. Defaults to every series, so set it when
   * marks share a chart, as bars and a line do in a combo.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /**
   * Specify a color per bar from its row, for bars that read by sign or
   * state. A bar without one keeps its series color.
   * @type {((datum: any, index: number, series: string | number) => import("../utils/tokens.js").VizColor | undefined) | undefined}
   */
  export let colorOf = undefined;

  /**
   * Specify where a value label sits: outside the bar's end, inside it, or
   * `"auto"`, outside where the bar is wide enough and hidden where not.
   * On a stacked chart, outside labels are the stack totals. On a normalized
   * one, each label is a share and sits inside.
   * @type {"none" | "auto" | "outside" | "inside"}
   */
  export let labels = "none";

  /**
   * Specify the label format. Defaults to the axis format.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let labelFormat = undefined;

  /**
   * Specify a fill pattern per series, so series tell apart in print and
   * under forced colors: `"auto"` cycles solid, diagonal, dots, crosshatch,
   * horizontal, vertical in series order, or a map names one per series.
   * @type {"auto" | Partial<Record<string, import("./shapes.js").Pattern>> | undefined}
   */
  export let pattern = undefined;

  import { getContext, onMount } from "svelte";
  import { resolveFormat } from "../utils/format-compact.js";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { onColor, vizColor } from "../utils/tokens.js";
  import { buildBars, stackedExtent } from "./bar-geometry.js";
  import { layoutBarLabels } from "./bar-labels.js";
  import { CHART_CONTEXT } from "./context.js";
  import { besidePrior, pickGroups, withoutPrior } from "./model.js";
  import {
    assignShapes,
    PATTERNS,
    patternTile,
    patternTileId,
  } from "./shapes.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    shareAt,
    size,
    hover,
    useBand,
    includeY,
    clip,
    selectedKeys,
    emphasis,
    brush,
    highlight,
    setShapes,
    ids,
  } = getContext(CHART_CONTEXT);

  // Bars need one slot per x, asked for up front so the server render has it.
  const releaseBand = useBand();

  /** @type {Array<() => void>} */
  let releases = [];
  /** @type {[number, number] | null} */
  let registered = null;

  // A stack is taller than any one value, so the domain has to know about it.
  // Registering changes the domain, which rebuilds the groups, which runs
  // this again: only write when the extent itself moved, or it never settles.
  /**
   * @param {typeof picked} current
   * @param {typeof mode} currentMode
   */
  function include(current, currentMode) {
    const next = currentMode === "stacked" ? stackedExtent(current) : null;
    if (
      next === registered ||
      (next &&
        registered &&
        next[0] === registered[0] &&
        next[1] === registered[1])
    ) {
      return;
    }
    for (const release of releases) release();
    releases = next ? [includeY(next[0]), includeY(next[1])] : [];
    registered = next;
  }

  // In a stack only the part at the base can be compared, so the highlighted
  // series goes there. A prior period has no place in it.
  $: picked = pickGroups(
    mode === "grouped" ? besidePrior($groups) : withoutPrior($groups),
    series,
  );
  $: mine =
    mode === "grouped" || $highlight.length === 0
      ? picked
      : [...picked].sort(
          (a, b) =>
            Number($highlight.includes(b.key)) -
            Number($highlight.includes(a.key)),
        );
  const patternId = ids.next("pattern");
  $: patterns = assignShapes(
    withoutPrior(mine).map((group) => group.key),
    pattern,
    PATTERNS,
  );
  $: setShapes(patterns, "pattern");
  $: tiles = mine
    .filter((group) => (patterns.get(group.key) ?? "solid") !== "solid")
    .map((group) => ({
      key: group.key,
      id: patternTileId(patternId, group.key),
      color: group.color,
      ...patternTile(
        /** @type {import("./shapes.js").Pattern} */ (patterns.get(group.key)),
      ),
    }));
  $: tileOf = new Map(tiles.map((tile) => [tile.key, tile]));
  $: include(mine, mode);
  // Depends on groups and scales only, so hover never rebuilds a bar.
  $: bars = buildBars(mine, $scales, { mode, padding, maxBarWidth });
  // A tile anchored at each bar's base, sized to divide its width, so the
  // pattern starts at one edge and ends at the other instead of wherever
  // the plot's origin happens to cut it.
  $: anchored = bars.flatMap((bar) => {
    const tile = tileOf.get(bar.series);
    if (!tile) return [];
    const across = $scales.horizontal ? bar.height : bar.width;
    const size =
      across > 0
        ? across / Math.max(1, Math.round(across / tile.size))
        : tile.size;
    return [
      {
        key: bar.key,
        id: patternTileId(tile.id, bar.key),
        base: tile.id,
        color: tile.color,
        x: bar.x,
        y: $scales.horizontal ? bar.y : bar.y + bar.height,
        size,
      },
    ];
  });
  // With one series there is no series to pick, so the names are of bars.
  // Those keep the series color, since a color each reads as more series.
  $: context =
    mine.length === 1 ? contextColors($scales.categories, $highlight) : {};
  /** @type {(slot: number) => boolean} */
  let outside;
  $: outside = (slot) =>
    $brush !== null && (slot < $brush[0] || slot > $brush[1]);
  $: colors = new Map(
    bars.map((bar) => [
      bar.key,
      (mine.length === 1 && outside(bar.slot)
        ? CONTEXT_COLOR
        : colorOf
          ? vizColor(colorOf(bar.datum, bar.index, bar.series))
          : context[$scales.categories[bar.slot]] === CONTEXT_COLOR
            ? CONTEXT_COLOR
            : undefined) ?? bar.color,
    ]),
  );
  /** @param {string | undefined} color */
  function textOn(color) {
    return color === CONTEXT_COLOR ? "var(--cds-text-primary)" : onColor(color);
  }
  $: fillOf = new Map(anchored.map((tile) => [tile.key, `url(#${tile.id})`]));
  /**
   * One pixel between the parts of a stack, so parts of one color, as gray
   * ones are, still show as parts. Not at the base, nor in a sliver.
   * @param {import("./bar-geometry.js").BarRect} bar
   * @param {string} currentMode
   * @param {import("./model.js").ChartScales} scale
   */
  function seam(bar, currentMode, scale) {
    if (currentMode === "grouped") return 0;
    const zero = scale.y.start;
    const [start, length] = scale.horizontal
      ? [bar.x, bar.width]
      : [bar.y, bar.height];
    const near = Math.min(
      Math.abs(start - zero),
      Math.abs(start + length - zero),
    );
    return near > 0.5 && length > 3 ? 1 : 0;
  }

  $: format =
    labelFormat === undefined ? undefined : resolveFormat(labelFormat);
  $: priorOf = new Map(
    mine.flatMap((group) =>
      group.ghost === undefined ? [] : [[group.key, group.ghost]],
    ),
  );
  $: axisOf = new Map(mine.map((group) => [group.key, group.axis]));
  /** @type {(value: number, key: string | number, slot?: number) => string} */
  let write;
  $: write = (value, key, slot) => {
    if (format) return format(value);
    const share = slot === undefined ? undefined : $shareAt?.(slot).get(key);
    if (share !== undefined) return share;
    return axisOf.get(key) === "y2"
      ? $scales.y2Format(value)
      : $scales.yFormat(value);
  };
  // On a pattern or a light bar, a label keeps its halo.
  $: solid = new Set(
    bars
      .filter((bar) => !fillOf.has(bar.key) && !priorOf.has(bar.series))
      .map((bar) => bar.key),
  );
  $: labelBoxes =
    labels === "none"
      ? []
      : layoutBarLabels(bars, {
          mode,
          // Past its end, a part of a whole bar would cover the next one.
          where: mode === "normalized" ? "inside" : labels,
          horizontal: $scales.horizontal,
          room: {
            x0: $scales.plot.x0,
            x1: $size.width,
            y0: 0,
            y1: $scales.plot.y1,
          },
          write,
        });
  $: dimmed = new Set(
    bars
      .filter(
        (bar) =>
          ($hover !== null && $hover.x !== bar.slot) ||
          ($emphasis !== null &&
            $emphasis !== (priorOf.get(bar.series) ?? bar.series)) ||
          (mine.length > 1 && outside(bar.slot)),
      )
      .map((bar) => bar.key),
  );
  $: band =
    $hover && $scales.step
      ? {
          x: $scales.x.map($hover.x) - $scales.step / 2,
          width: $scales.step,
        }
      : null;

  onMount(() => () => {
    releaseBand();
    for (const release of releases) release();
  });
</script>

<g clip-path={$clip} class:bx--viz-bars={true} {...$$restProps}>
  {#if tiles.length > 0}
    <defs>
      {#each tiles as tile (tile.id)}
        <pattern
          id={tile.id}
          class:bx--viz-pattern={true}
          patternUnits="userSpaceOnUse"
          viewBox="0 0 {tile.size} {tile.size}"
          width={tile.size}
          height={tile.size}
          style:--bx-viz-color={tile.color}
        >
          <rect
            class:bx--viz-pattern__tint={true}
            width={tile.size}
            height={tile.size}
          />
          <path
            class:bx--viz-pattern__stroke={true}
            class:bx--viz-pattern__stroke--dots={tile.dots}
            d={tile.d}
          />
        </pattern>
      {/each}
      {#each anchored as tile (tile.key)}
        <pattern
          id={tile.id}
          href="#{tile.base}"
          x={tile.x}
          y={tile.y}
          width={tile.size}
          height={tile.size}
          style:--bx-viz-color={tile.color}
        />
      {/each}
    </defs>
  {/if}
  {#if band}
    <rect
      class:bx--viz-bars__band={true}
      x={$scales.horizontal ? $scales.plot.x0 : band.x}
      y={$scales.horizontal ? band.x : $scales.plot.y0}
      width={$scales.horizontal
        ? $scales.plot.x1 - $scales.plot.x0
        : band.width}
      height={$scales.horizontal
        ? band.width
        : $scales.plot.y1 - $scales.plot.y0}
      aria-hidden="true"
    />
  {/if}
  {#each bars as bar (bar.key)}
    {@const cut = seam(bar, mode, $scales)}
    <rect
      class:bx--viz-bars__bar={true}
      class:bx--viz-bars__bar--dimmed={dimmed.has(bar.key)}
      class:bx--viz-bars__bar--prior={priorOf.has(bar.series)}
      class:bx--viz-bars__bar--selected={$selectedKeys.has(bar.key)}
      class:bx--viz-bars__bar--top={bar.end === "top"}
      class:bx--viz-bars__bar--right={bar.end === "right"}
      class:bx--viz-bars__bar--bottom={bar.end === "bottom"}
      class:bx--viz-bars__bar--left={bar.end === "left"}
      x={bar.x + ($scales.horizontal && bar.value > 0 ? cut : 0)}
      y={bar.y + (!$scales.horizontal && bar.value < 0 ? cut : 0)}
      width={bar.width - ($scales.horizontal ? cut : 0)}
      height={bar.height - ($scales.horizontal ? 0 : cut)}
      style:--bx-viz-color={colors.get(bar.key)}
      style:fill={fillOf.get(bar.key)}
    />
  {/each}
  {#each labelBoxes as box (box.key)}
    <text
      class:bx--viz-labels__label={true}
      class:bx--viz-labels__label--inside={box.inside && solid.has(box.key)}
      class:bx--viz-labels__label--dimmed={box.inside &&
        solid.has(box.key) &&
        dimmed.has(box.key)}
      style:--bx-viz-on-color={box.inside
        ? textOn(colors.get(box.key))
        : undefined}
      x={box.anchor === "middle" ? box.x + box.width / 2 : box.x}
      y={box.y + box.height - 3}
      text-anchor={box.anchor}
    >
      {box.text}
    </text>
  {/each}
</g>
