<script>
  /** @restProps {g} */

  /**
   * Specify how series share the plot.
   * `"normalized"` expects the chart's `yDomain` to be `[0, 1]`.
   * @type {"none" | "stacked" | "normalized" | "stream"}
   */
  export let stack = "none";

  /**
   * Specify the curve. `"monotone"` is smooth and never overshoots the data.
   * @type {"linear" | "step" | "step-before" | "step-after" | "monotone"}
   */
  export let curve = "linear";

  /**
   * Specify the fill opacity.
   * Defaults to `0.3` for overlapping layers, so every series stays visible,
   * and to `0.8` for stacked ones.
   * @type {number | undefined}
   */
  export let opacity = undefined;

  /**
   * Specify where the names go: at the end of each layer, or nowhere.
   * `"auto"` puts up to four at the ends where they fit, and leaves the
   * rest to the legend.
   * @type {"none" | "auto" | "end"}
   */
  export let labels = "none";

  /** Set to `false` to hide the point on the focused datum */
  export let points = true;

  /**
   * Specify the series to draw. Defaults to every series, so set it when
   * marks share a chart, as bars and a line do in a combo.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /**
   * Specify a fill pattern per series: `"auto"` cycles solid, diagonal,
   * dots, crosshatch, horizontal, vertical in series order, or a map names
   * one per series.
   * @type {"auto" | Partial<Record<string, import("./shapes.js").Pattern>> | undefined}
   */
  export let pattern = undefined;

  import { getContext, onMount } from "svelte";
  import { areaExtent, buildAreas } from "./area-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import {
    NAME_GAP,
    namesRoom,
    placeNames,
    prefersNames,
  } from "./end-names.js";
  import { pickGroups, withoutPrior } from "./model.js";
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
    size,
    hover,
    includeY,
    clip,
    emphasis,
    highlight,
    named,
    reserveMargin,
    setShapes,
    ids,
    useOrder,
  } = getContext(CHART_CONTEXT);
  const releaseOrder = useOrder();

  /** @type {Array<() => void>} */
  let releases = [];
  /** @type {[number, number] | null} */
  let registered = null;

  // A stack is taller than any one value, so the domain has to know about it.
  // Registering rebuilds the series, which runs this again: only write when
  // the extent itself moved, or it never settles.
  /**
   * @param {typeof picked} current
   * @param {typeof stack} mode
   */
  function include(current, mode) {
    const next = areaExtent(current, mode);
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

  // In a stack only the layer at the base can be compared, so the highlighted
  // series goes there. A prior period has no place in it.
  $: picked = pickGroups(
    stack === "none" ? $groups : withoutPrior($groups),
    series,
  );
  $: mine =
    stack === "none" || $highlight.length === 0
      ? picked
      : [...picked].sort(
          (a, b) =>
            Number($highlight.includes(b.key)) -
            Number($highlight.includes(a.key)),
        );
  $: include(mine, stack);
  // Depends on groups and scales only, so hover never rebuilds a layer.
  const patternId = ids.next("pattern");
  $: patterns = assignShapes(
    withoutPrior(picked).map((group) => group.key),
    pattern,
    PATTERNS,
  );
  $: setShapes(patterns, "pattern");
  $: tiles = picked
    .filter((group) => (patterns.get(group.key) ?? "solid") !== "solid")
    .map((group) => ({
      key: group.key,
      id: patternTileId(patternId, group.key),
      color: group.color,
      ...patternTile(
        /** @type {import("./shapes.js").Pattern} */ (patterns.get(group.key)),
      ),
    }));
  $: fillOf = new Map(tiles.map((tile) => [tile.key, `url(#${tile.id})`]));
  $: layers = buildAreas(mine, $scales, { stack, curve });
  $: priorOf = new Map(
    mine.flatMap((group) =>
      group.ghost === undefined ? [] : [[group.key, group.ghost]],
    ),
  );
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

  $: nameKeys = mine
    .filter((group) => !group.hidden && group.ghost === undefined)
    .map((group) => group.key);
  $: atEnds =
    labels === "end" ||
    (labels === "auto" &&
      prefersNames(nameKeys, $size.width, $highlight.length > 0));
  $: setNamed(labels === "auto", atEnds);
  $: reserveNames(atEnds ? namesRoom(nameKeys) : 0);
  $: lastX = Math.max(...layers.map((layer) => Math.max(...layer.tops.keys())));
  // A name sits in the middle of its layer's end, which is what it names. On a
  // layer that ends early it stays inside, off the layers that go on.
  $: names = atEnds
    ? placeNames(
        layers.flatMap((layer) => {
          const end = Math.max(...layer.tops.keys());
          const top = layer.tops.get(end);
          if (top === undefined || !nameKeys.includes(layer.key)) return [];
          const base = layer.bases.get(end) ?? top;
          return [
            {
              key: layer.key,
              x: $scales.x.map(end),
              y: (top + base) / 2,
              strong: $highlight.includes(layer.key),
              inside: stack !== "none" && end < lastX,
            },
          ];
        }),
        $scales.plot,
      )
    : [];
  $: fill = opacity ?? (stack === "none" ? 0.3 : 0.8);
  $: hoveredXs = new Map(
    $hover?.points.map((point) => [point.series, point.x]),
  );
  $: dots = points
    ? layers.flatMap((layer) => {
        const x = hoveredXs.get(layer.key);
        if (x === undefined) return [];
        const y = layer.tops.get(x);
        if (y === undefined) return [];
        return [{ key: layer.key, color: layer.color, x: $scales.x.map(x), y }];
      })
    : [];

  onMount(() => () => {
    releaseOrder();
    for (const release of releases) release();
    reserveNames(0);
    setNamed(false, false);
  });
</script>

<g clip-path={$clip} class:bx--viz-area={true} {...$$restProps}>
  {#if tiles.length > 0}
    <defs>
      {#each tiles as tile (tile.id)}
        <pattern
          id={tile.id}
          class:bx--viz-pattern={true}
          patternUnits="userSpaceOnUse"
          x={$scales.plot.x0}
          y={$scales.plot.y1}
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
    </defs>
  {/if}
  {#each layers as layer (layer.key)}
    {#if !priorOf.has(layer.key)}
      <path
        class:bx--viz-area__fill={true}
        class:bx--viz-area__fill--dimmed={$emphasis !== null &&
          $emphasis !== layer.key}
        d={layer.area}
        fill-opacity={fillOf.has(layer.key) ? 1 : fill}
        style:--bx-viz-color={layer.color}
        style:fill={fillOf.get(layer.key)}
      />
    {/if}
  {/each}
  {#each layers as layer (layer.key)}
    <path
      class:bx--viz-area__line={true}
      class:bx--viz-area__line--prior={priorOf.has(layer.key)}
      class:bx--viz-area__line--dimmed={$emphasis !== null &&
        $emphasis !== (priorOf.get(layer.key) ?? layer.key)}
      d={layer.line}
      style:--bx-viz-color={layer.color}
    />
  {/each}
  {#each dots as dot (dot.key)}
    <circle
      class:bx--viz-line__point={true}
      class:bx--viz-line__point--hover={true}
      cx={dot.x}
      cy={dot.y}
      r="4"
      style:--bx-viz-color={dot.color}
    />
  {/each}
</g>
{#each names as name (name.key)}
  <text
    class:bx--viz-labels__label={true}
    class:bx--viz-labels__label--strong={name.strong}
    x={name.inside ? name.x - 2 * NAME_GAP : name.x}
    y={name.y + name.height - 3}
    text-anchor={name.inside ? "end" : undefined}
  >
    {name.text}
  </text>
{/each}
