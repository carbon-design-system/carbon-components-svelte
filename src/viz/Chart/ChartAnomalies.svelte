<script>
  /**
   * @template [T=any]
   */

  /** @restProps {g} */

  /**
   * Specify which data to mark: a key of a boolean field, or a function of
   * the row, its index in its series, and the series. `flagAnomalies` finds
   * the values that are far from the others.
   * @type {(keyof T & string) | ((row: T, index: number, series: string | number) => boolean | null | undefined)}
   */
  export let when;

  /** Specify the name of a marked value in the tooltip and for a screen reader */
  export let label = "Anomaly";

  /** Specify the width of a marker, in pixels */
  export let size = 10;

  /**
   * Specify the series to mark. Defaults to every series.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  import { getContext, onMount } from "svelte";
  import ChartNoteMark from "./ChartNoteMark.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { holdLimits } from "./hold-limits.js";
  import { datumAt, pickGroups, yScaleOf } from "./model.js";

  /** More of them than this are only counted in the description. */
  const MOST_SAID = 5;
  const ANOMALY = /** @type {const} */ ("anomaly");

  /** @type {import("./context.js").ChartContext<T>} */
  const { groups, scales, clip, describeLimit, setNotes } =
    getContext(CHART_CONTEXT);

  const own = {};
  const limits = holdLimits(describeLimit);
  onMount(() => () => {
    limits.set([]);
    setNotes(own, []);
  });

  $: flagged = flaggedIn(
    pickGroups($groups, series).filter((group) => !group.hidden),
    when,
  );
  $: limits.set(
    flagged.length === 0
      ? []
      : [
          flagged.length > MOST_SAID
            ? { label, count: flagged.length }
            : {
                label,
                points: flagged.map(({ x, y, group }) => ({
                  x,
                  y,
                  axis: group.axis,
                })),
              },
        ],
  );
  // Depends on the data and the scales only, so hover never draws one again.
  $: markers = flagged.map((point) => {
    const along = $scales.x.map(point.x);
    const across = yScaleOf($scales, point.group).map(point.y);
    const [x, y] = $scales.horizontal ? [across, along] : [along, across];
    return { ...point, mark: { x, y, size, kind: ANOMALY, clip: $clip } };
  });
  $: setNotes(
    own,
    markers.map(({ x, group, mark }) => ({
      x,
      label,
      series: group.key,
      mark,
    })),
  );

  /**
   * @param {ReadonlyArray<import("./model.js").ChartGroup<T>>} list
   * @param {typeof when} test
   */
  function flaggedIn(list, test) {
    return list.flatMap((group) =>
      Array.from(group.xs, (x, index) => ({
        key: `${group.key}:${index}`,
        group,
        index,
        x,
        y: group.ys[index],
      })).filter(({ y, index }) => {
        if (!Number.isFinite(y)) return false;
        const row = datumAt(group, index);
        return typeof test === "function"
          ? test(row, index, group.key)
          : row?.[test];
      }),
    );
  }
</script>

<g aria-hidden="true" {...$$restProps}>
  {#each markers as { key, mark } (key)}
    <ChartNoteMark {mark} />
  {/each}
</g>
