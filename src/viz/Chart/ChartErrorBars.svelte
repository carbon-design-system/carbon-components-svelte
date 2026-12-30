<script>
  /** @restProps {g} */

  /**
   * Specify how to read the low end of the range from a row: a key or a
   * function.
   * @type {import("../utils/accessor.js").Accessor<any, number | null | undefined> | undefined}
   */
  export let lo = undefined;

  /**
   * Specify how to read the high end of the range from a row.
   * @type {import("../utils/accessor.js").Accessor<any, number | null | undefined> | undefined}
   */
  export let hi = undefined;

  /**
   * Specify how to read an error that is as large on both sides of the
   * value, in place of `lo` and `hi`.
   * @type {import("../utils/accessor.js").Accessor<any, number | null | undefined> | undefined}
   */
  export let error = undefined;

  /** Specify the width of the caps, in pixels */
  export let cap = 6;

  /**
   * Specify the series to draw. Defaults to every series.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /** Specify the name of the range in the tooltip */
  export let rangeLabel = "Range";

  /**
   * Specify how a range is written, from both of its ends.
   * @type {(low: string, high: string) => string}
   */
  export let rangeText = (low, high) => `${low} to ${high}`;

  /**
   * Specify the options of grouped or stacked bars, to center each range on
   * its bar. A range without them is centered on its slot.
   * @type {{ mode?: "grouped" | "stacked"; padding?: number; maxBarWidth?: number } | undefined}
   */
  export let bars = undefined;

  import { getContext, onMount } from "svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { buildBars } from "./bar-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";
  import { datumAt, lowEndOf, pickGroups, yScaleOf } from "./model.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, clip, includeY, setRanges } =
    getContext(CHART_CONTEXT);

  // A range reaches past its value, so the domain has to know.
  const extents = {
    y: holdExtent((value) => includeY(value, "y")),
    y2: holdExtent((value) => includeY(value, "y2")),
  };
  const own = {};
  onMount(() => () => {
    setRanges(own, null);
    extents.y.set(null);
    extents.y2.set(null);
  });

  $: mine = pickGroups($groups, series).filter((group) => !group.hidden);
  $: ranges = rangesOf(mine, {
    loOf: lo === undefined ? undefined : toAccessor(lo),
    hiOf: hi === undefined ? undefined : toAccessor(hi),
    errorOf: error === undefined ? undefined : toAccessor(error),
  });
  $: for (const axis of /** @type {const} */ (["y", "y2"])) {
    extents[axis].set(
      extentOf(
        ranges
          .filter(({ group }) => (group.axis === "y2" ? "y2" : "y") === axis)
          .flatMap(({ low, high }) => [low, high]),
      ),
    );
  }
  $: setRanges(
    own,
    new Map(
      ranges.map(({ key, low, high }) => [
        key,
        { low, high, label: rangeLabel, write: rangeText },
      ]),
    ),
  );
  $: centers = new Map(
    bars
      ? buildBars(mine, $scales, bars).map((bar) => [
          `${bar.series}:${bar.index}`,
          $scales.horizontal ? bar.y + bar.height / 2 : bar.x + bar.width / 2,
        ])
      : [],
  );
  // Depends on the data and the scales only, so hover never draws one again.
  $: paths = ranges.flatMap(({ key, group, x, low, high }) => {
    const y = yScaleOf($scales, group);
    const to = y.map(high);
    if (!Number.isFinite(to)) return [];
    const at = centers.get(key) ?? $scales.x.map(x);
    const caps = [y.map(low), to].filter(Number.isFinite);
    const d = rangePath(at, [lowEndOf(y, low), to], {
      caps,
      half: cap / 2,
      horizontal: $scales.horizontal,
    });
    return [{ key, d }];
  });

  /**
   * @param {typeof mine} list
   * @param {{ loOf?: (row: any, i: number) => number | null | undefined; hiOf?: (row: any, i: number) => number | null | undefined; errorOf?: (row: any, i: number) => number | null | undefined }} read
   */
  function rangesOf(list, { loOf, hiOf, errorOf }) {
    return list.flatMap((group) =>
      Array.from(group.xs, (x, i) => {
        const row = datumAt(group, i);
        const value = group.ys[i];
        const off = errorOf?.(row, i);
        const low = errorOf ? value - (off ?? Number.NaN) : loOf?.(row, i);
        const high = errorOf ? value + (off ?? Number.NaN) : hiOf?.(row, i);
        return {
          key: `${group.key}:${i}`,
          group,
          x,
          low: low ?? Number.NaN,
          high: high ?? Number.NaN,
        };
      }).filter(
        ({ low, high }) => Number.isFinite(low) && Number.isFinite(high),
      ),
    );
  }

  /**
   * @param {number} at
   * @param {[number, number]} ends
   * @param {{ caps: number[]; half: number; horizontal: boolean }} options
   */
  function rangePath(at, [from, to], { caps, half, horizontal }) {
    const start = at - half;
    const end = at + half;
    const stem = horizontal ? `M${from},${at}H${to}` : `M${at},${from}V${to}`;
    const across = caps.map((place) =>
      horizontal ? `M${place},${start}V${end}` : `M${start},${place}H${end}`,
    );
    return stem + across.join("");
  }
</script>

<g clip-path={$clip} {...$$restProps}>
  {#each paths as { key, d } (key)}
    <path class:bx--viz-errors__halo={true} {d} />
    <path class:bx--viz-errors__bar={true} {d} />
  {/each}
</g>
