<script>
  /**
   * @template [T=any]
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one per bar and answer.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function. It names the bar
   * of a row, such as a question.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function. It reads an
   * amount, which is zero or more on both sides.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the series accessor: a property name or a function. It names the
   * part of the bar, such as an answer.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let series;

  /**
   * Specify the parts from one end to the other. Defaults to the order first
   * seen in the data.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let order = undefined;

  /**
   * Specify the part that lies half on each side, such as "Neutral".
   * @type {string | undefined}
   */
  export let middle = undefined;

  /**
   * Specify whether a bar shows the shares of its own total, or the amounts.
   * @type {"share" | "amount"}
   */
  export let mode = "share";

  /**
   * Specify the colors of the two sides.
   * @type {"red-cyan" | "purple-teal"}
   */
  export let hue = "red-cyan";

  /**
   * Specify the names over the sums of the two sides, such as
   * `["Disagree", "Agree"]`.
   * @type {readonly [string, string] | undefined}
   */
  export let sides = undefined;

  /**
   * Specify the bars or the parts that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify how amounts are written: `Intl.NumberFormat` options or a
   * function. A share is a number from 0 to 1. Defaults to whole percents, or
   * to compact amounts.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `false` to hide the legend */
  export let legend = true;

  /**
   * Set to `true` to show a toolbar with a download, or pass the toolbar's
   * own props, such as `filename` or `copy`. The chart is a table already.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { buildDiverging, divergingSteps } from "./diverging-geometry.js";

  const localeContext = getLocaleContext();

  const MIDDLE_COLOR = "var(--cds-border-subtle)";
  const FORMATS = {
    share: { style: "percent", maximumFractionDigits: 0 },
    amount: { notation: "compact" },
  };

  /** @type {HTMLDivElement | null} */
  let table = null;
  /** @type {import("../Chart/context.js").ChartTip | null} */
  let tip = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: xOf = toAccessor(x);
  $: yOf = toAccessor(y);
  $: seriesOf = toAccessor(series);
  $: parts = order ?? [
    ...new Set(data.map((row, i) => String(seriesOf(row, i)))),
  ];
  // Depends on the data and the options only.
  $: chart = buildDiverging(data, {
    row: xOf,
    part: seriesOf,
    value: yOf,
    order: parts,
    middle,
    share: mode === "share",
  });
  $: grays = contextColors(
    [...chart.rows.map((row) => row.key), ...parts],
    highlight,
  );
  $: marksParts = parts.some(
    (name) => grays[name] && grays[name] !== CONTEXT_COLOR,
  );
  $: marksRows = chart.rows.some(
    (row) => grays[row.key] && grays[row.key] !== CONTEXT_COLOR,
  );
  $: steps = divergingSteps(parts, chart.split, middle).map((n) =>
    String(n).padStart(2, "0"),
  );
  $: colors = steps.map((n) => `var(--cds-viz-div-${hue}-${n})`);
  $: write = resolveFormat(
    format ?? /** @type {Intl.NumberFormatOptions} */ (FORMATS[mode]),
    effectiveLocale,
  );
  // With one part on each side, the bar already says the sum.
  $: sums = parts.length - (chart.at >= 0 ? 1 : 0) > 2;
  $: sideNames = sides ?? [
    parts.slice(0, chart.split).join(", "),
    parts.slice(chart.at >= 0 ? chart.at + 1 : chart.split).join(", "),
  ];
  $: rowHeader =
    typeof x === "string" ? x.charAt(0).toUpperCase() + x.slice(1) : "";
  $: readRows = () => ({
    columns: [rowHeader || "x", ...parts],
    rows: chart.rows.map((row) => [
      row.key,
      ...row.parts.map((part) => part.value),
    ]),
  });

  /**
   * @param {HTMLElement} bar
   * @param {string} name
   * @param {{ label: string; value: string; color: string }} part
   */
  function showTip(bar, name, part) {
    if (!table) return;
    const room = table.getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    tip = {
      x: (box.left + box.width / 2 - room.left) / room.width,
      y: [box.top - room.top, box.bottom - room.top],
      title: name,
      rows: [part],
    };
  }

  /**
   * @param {string} row
   * @param {string} part
   * @param {Record<string, string>} context
   * @param {boolean} byRow
   * @param {boolean} byPart
   */
  function isGray(row, part, context, byRow, byPart) {
    return (
      (byRow && context[row] === CONTEXT_COLOR) ||
      (byPart && context[part] === CONTEXT_COLOR)
    );
  }
</script>

<ChartFrame
  bind:ref
  drawn={false}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={chart.rows.length === 0}
  read={readRows}
  {tip}
  legend={legend
    ? parts.map((name, i) => ({
        label: name,
        color: isGray("", name, grays, false, marksParts)
          ? CONTEXT_COLOR
          : i === chart.at
            ? MIDDLE_COLOR
            : colors[i],
      }))
    : []}
  {...$$restProps}
>
  <div bind:this={table} class:bx--viz-diverging-room={true}>
    <table class:bx--viz-diverging={true} aria-label={title || undefined}>
      <thead class:bx--visually-hidden={!sums || !sides}>
        <tr>
          <th scope="col">
            <span class:bx--visually-hidden={true}>{rowHeader}</span>
          </th>
          {#if sums}
            <th
              scope="col"
              class:bx--viz-diverging__sum={true}
              class:bx--viz-diverging__sum--start={true}>{sideNames[0]}</th
            >
          {/if}
          <th scope="col">
            <span class:bx--visually-hidden={true}>{parts.join(", ")}</span>
          </th>
          {#if sums}
            <th scope="col" class:bx--viz-diverging__sum={true}
              >{sideNames[1]}</th
            >
          {/if}
        </tr>
      </thead>
      <tbody>
        {#each chart.rows as row (row.key)}
          <tr>
            <th
              scope="row"
              class:bx--viz-diverging__name={true}
              class:bx--viz-diverging__name--strong={marksRows &&
                grays[row.key] !== CONTEXT_COLOR}
              ><span><bdi>{row.key}</bdi></span></th
            >
            {#if sums}
              <td
                class:bx--viz-diverging__sum={true}
                class:bx--viz-diverging__sum--start={true}>{write(row.left)}</td
              >
            {/if}
            <td class:bx--viz-diverging__cell={true}>
              <div
                class:bx--viz-diverging__track={true}
                style:--bx-viz-zero="{chart.zero}%"
              >
                <span style:inline-size="{row.start}%"></span>
                {#each row.parts as part, i (part.name)}
                  {#if part.pct > 0}
                    {@const gray = isGray(
                      row.key,
                      part.name,
                      grays,
                      marksRows,
                      marksParts,
                    )}
                    <!-- svelte-ignore a11y-no-static-element-interactions -->
                    <span
                      class:bx--viz-diverging__part={true}
                      class:bx--viz-diverging__part--middle={i === chart.at}
                      class:bx--viz-diverging__part--context={gray}
                      style:inline-size="{part.pct}%"
                      style:--bx-viz-color={colors[i]}
                      style:--bx-viz-on="var(--cds-viz-on-div-{steps[i]})"
                      on:mouseenter={(event) =>
                        showTip(event.currentTarget, row.key, {
                          label: part.name,
                          value: write(part.amount),
                          color: gray
                            ? CONTEXT_COLOR
                            : i === chart.at
                              ? MIDDLE_COLOR
                              : colors[i],
                        })}
                      on:mouseleave={() => {
                        tip = null;
                      }}
                    >
                      <span class:bx--visually-hidden={true}>{part.name}</span>
                      <span class:bx--viz-diverging__value={true}
                        >{write(part.amount)}</span
                      >
                    </span>{" "}
                  {/if}
                {/each}
              </div>
            </td>
            {#if sums}
              <td class:bx--viz-diverging__sum={true}>{write(row.right)}</td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
