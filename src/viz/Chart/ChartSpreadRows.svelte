<script>
  /**
   * @internal
   * The rows of the tooltip of a chart that shows how groups spread.
   */

  /** @type {ReadonlyArray<import("./model.js").TooltipPoint>} */
  export let points = [];

  /** @type {number | undefined} */
  export let count = undefined;

  export let countLabel = "Count";

  /** @type {import("../utils/format-compact.js").NumberFormat | undefined} */
  export let format = undefined;

  /** @type {string | undefined} */
  export let locale = undefined;

  import { getNumberFormatter } from "../../utils/intl-formatter-cache.js";
  import { decimalsOf } from "../utils/spread.js";
  import ChartTooltipRow from "./ChartTooltipRow.svelte";

  $: digits = decimalsOf(points.map((point) => point.y));
  // The same decimals in each row, so the column lines up.
  $: even = getNumberFormatter(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
</script>

{#each points as point (point.series)}
  <ChartTooltipRow
    label={String(point.series)}
    value={format ? point.value : even.format(point.y)}
  />
{/each}
<ChartTooltipRow label={countLabel} value={String(count ?? "")} />
