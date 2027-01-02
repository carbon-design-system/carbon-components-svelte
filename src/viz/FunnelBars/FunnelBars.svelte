<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @restProps {table}
   * @event {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number; originalEvent: Event }} select Fires when a stage is activated by click or keyboard. Requires `selectable`.
   * @event {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number } | null} hover Fires when the pointer or focus enters a stage, and with `null` when it leaves. Requires `selectable`.
   * @slot {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number }} label
   * @slot {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number; formattedValue: string }} value
   * @slot {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number; kind: "step" | "overall" }} rate
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `stages`.
   */

  /**
   * Specify the stages, in order.
   * @type {ReadonlyArray<import("../utils/funnel.js").FunnelStage<Id>>}
   */
  export let stages = [];

  /**
   * Specify the accessible name, used as the table caption.
   */
  export let label = "";

  /**
   * Specify which conversion rate to show.
   * `"step"` is relative to the previous stage, `"overall"` to the first.
   * @type {"none" | "step" | "overall" | "both"}
   */
  export let rate = "overall";

  /**
   * Emphasize a stage: the one with the largest absolute drop, or a stage id.
   * @type {"none" | "largest-drop" | Id}
   */
  export let highlight = "none";

  /** Set to `true` to show the change from the previous stage: a hatched bar and a percentage */
  export let showDrop = false;

  /**
   * Set to `true` to show the median time each stage took to reach from the
   * previous one, read from each stage's `medianDurationMs`.
   */
  export let showDuration = false;

  /**
   * Specify the bar alignment. `"center"` gives the classic funnel silhouette.
   * @type {"start" | "center"}
   */
  export let align = "start";

  /**
   * Specify the shape. `"tapered"` centers the bars and joins each one to the
   * next with a slope, so the stages read as one funnel. Bar widths stay
   * honest: only the joins slope.
   * @type {"bars" | "tapered"}
   */
  export let shape = "bars";

  /**
   * Specify the bar length scale.
   * `"sqrt"` keeps a very small last stage visible, and adds a "Not to scale" note.
   * @type {"linear" | "sqrt"}
   */
  export let scale = "linear";

  /**
   * Specify the bar color. A stage's own `color` takes precedence.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the row size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Set to `true` to make stages selectable */
  export let selectable = false;

  /**
   * Specify the selected stage id.
   * @type {Id | undefined}
   */
  export let selected = undefined;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `stages` */
  export let emptyText = "No data";

  /** Specify the note shown when `scale` is not linear */
  export let notToScaleText = "Not to scale";

  /**
   * Override the words that only screen readers read: the column headers, the
   * overall conversion in the caption, and what the icon of `highlight` says.
   * @type {{ stage?: string; value?: string; step?: string; overall?: string; duration?: string; change?: string; conversion?: string; largestDrop?: string; highlighted?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the table element.
   * @bindable readonly
   * @type {null | HTMLTableElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import BuiltinWarningAltFilled from "../../icons/WarningAltFilled.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import {
    formatDuration,
    formatPercent,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { getFunnelStats } from "../utils/funnel.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  const SKELETON_WIDTHS = [100, 65, 40, 20];

  const dispatch = createEventDispatcher();

  const { WarningAltFilled = BuiltinWarningAltFilled } = getIconContext();

  let focusedIndex = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: funnel = getFunnelStats(stages, { scale });
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: percent = (/** @type {number | null} */ ratio) =>
    ratio === null
      ? ""
      : formatPercent(ratio, { locale: effectiveLocale, digits: 0 });
  $: headers = {
    stage: "Stage",
    value: "Value",
    step: "Conversion from previous stage",
    overall: "Conversion from first stage",
    duration: "Time from previous stage",
    change: "Change from previous stage",
    conversion: "Overall conversion",
    largestDrop: "Largest drop",
    highlighted: "Highlighted",
    ...translations,
  };
  $: showStep = rate === "step" || rate === "both";
  $: showOverall = rate === "overall" || rate === "both";
  $: showChange = showDrop || highlight !== "none";
  $: columnCount =
    3 +
    [showStep, showOverall, showDuration, showChange].filter(Boolean).length;
  $: ready = !loading && !error && stages.length > 0;
  $: caption = [
    label,
    ready && funnel.overallRate !== null
      ? `${headers.conversion} ${percent(funnel.overallRate)}`
      : "",
    ready && scale !== "linear" ? notToScaleText : "",
  ]
    .filter(Boolean)
    .join(". ");
  $: highlightIndex =
    highlight === "largest-drop"
      ? funnel.largestDropIndex
      : highlight === "none"
        ? -1
        : funnel.rows.findIndex((row) => row.stage.id === highlight);
  $: highlightText =
    highlight === "largest-drop" ? headers.largestDrop : headers.highlighted;
  $: tabStopIndex =
    focusedIndex >= 0 && focusedIndex < funnel.rows.length
      ? focusedIndex
      : Math.max(
          0,
          funnel.rows.findIndex((row) => row.stage.id === selected),
        );

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {(typeof funnel.rows)[number]} row
   * @param {Event} originalEvent
   */
  function select(row, originalEvent) {
    selected = row.stage.id;
    dispatch("select", { ...row, originalEvent });
  }
</script>

<table
  bind:this={ref}
  class:bx--viz-funnel-bars={true}
  class:bx--viz-funnel-bars--sm={size === "sm"}
  class:bx--viz-funnel-bars--lg={size === "lg"}
  class:bx--viz-funnel-bars--center={align === "center" || shape === "tapered"}
  class:bx--viz-funnel-bars--tapered={shape === "tapered"}
  class:bx--viz-funnel-bars--selectable={selectable}
  aria-busy={loading ? "true" : undefined}
  style:--bx-viz-color={vizColor(color)}
  use:rovingButtons={{
    enabled: selectable,
    selector: ".bx--viz-funnel-bars__button",
    orientation: "vertical",
    getActiveIndex: () => tabStopIndex,
    onMove: moveTo,
  }}
  {...$$restProps}
>
  {#if caption}
    <caption class:bx--visually-hidden={true}>
      {caption}
    </caption>
  {/if}
  <thead class:bx--visually-hidden={true}>
    <tr>
      <th scope="col">{headers.stage}</th>
      <td></td>
      <th scope="col">{headers.value}</th>
      {#if showStep}
        <th scope="col">{headers.step}</th>
      {/if}
      {#if showOverall}
        <th scope="col">{headers.overall}</th>
      {/if}
      {#if showDuration}
        <th scope="col">{headers.duration}</th>
      {/if}
      {#if showChange}
        <th scope="col">{headers.change}</th>
      {/if}
    </tr>
  </thead>
  <tbody>
    {#if loading}
      <!-- eslint-disable svelte/no-index-key -- skeleton rows are placeholders -->
      {#each SKELETON_WIDTHS as pct, i (i)}
        <!-- eslint-enable svelte/no-index-key -->
        <tr aria-hidden="true">
          <td class:bx--viz-funnel-bars__label={true}>
            <SkeletonText noMargin width="96px" />
          </td>
          <td class:bx--viz-funnel-bars__track-cell={true}>
            <div class:bx--viz-funnel-bars__track={true}>
              <div
                class:bx--viz-funnel-bars__skeleton={true}
                class:bx--skeleton__placeholder={true}
                style:--bx-viz-pct={pct}
              ></div>
            </div>
          </td>
          <td class:bx--viz-funnel-bars__value={true}>
            <SkeletonText noMargin width="32px" />
          </td>
        </tr>
      {/each}
    {:else if error}
      <tr>
        <td colspan={columnCount}>
          <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
            <slot name="error">{errorText}</slot>
          </div>
        </td>
      </tr>
    {:else if stages.length === 0}
      <tr>
        <td colspan={columnCount}>
          <div class:bx--viz-state={true}>
            <slot name="empty">{emptyText}</slot>
          </div>
        </td>
      </tr>
    {:else}
      {#each funnel.rows as row, i (row.stage.id)}
        {@const { stage, stats, index } = row}
        {@const highlighted = i === highlightIndex}
        <!-- The row click is a pointer convenience. The button is the accessible path. -->
        <tr
          class:bx--viz-funnel-bars__row={true}
          class:bx--viz-funnel-bars__row--highlight={highlighted}
          class:bx--viz-funnel-bars__row--selected={selectable &&
            stage.id === selected}
          style:--bx-viz-pct={stats.pct}
          style:--bx-viz-previous-pct={stats.previousPct}
          style:--bx-viz-next-pct={shape === "tapered"
            ? (funnel.rows[i + 1]?.stats.pct ?? stats.pct)
            : undefined}
          style:--bx-viz-color={vizColor(stage.color)}
          on:click={selectable ? (event) => select(row, event) : undefined}
          on:mouseenter={selectable ? () => dispatch("hover", row) : undefined}
          on:mouseleave={selectable ? () => dispatch("hover", null) : undefined}
        >
          <th scope="row" class:bx--viz-funnel-bars__label={true}>
            {#if selectable}
              <button
                type="button"
                class:bx--viz-funnel-bars__button={true}
                aria-pressed={stage.id === selected}
                tabindex={i === tabStopIndex ? 0 : -1}
                on:click|stopPropagation={(event) => select(row, event)}
                on:focus={() => {
                  focusedIndex = i;
                  dispatch("hover", row);
                }}
                on:blur={() => dispatch("hover", null)}
              >
                <slot name="label" {stage} {stats} {index}
                  ><span
                    class:bx--viz-funnel-bars__name={true}
                    use:overflowTitle>{stage.label}</span
                  ></slot
                >
              </button>
            {:else if stage.href}
              <a class:bx--link={true} href={stage.href}>
                <slot name="label" {stage} {stats} {index}
                  ><span
                    class:bx--viz-funnel-bars__name={true}
                    use:overflowTitle>{stage.label}</span
                  ></slot
                >
              </a>
            {:else}
              <slot name="label" {stage} {stats} {index}
                ><span class:bx--viz-funnel-bars__name={true} use:overflowTitle
                  >{stage.label}</span
                ></slot
              >
            {/if}
          </th>
          <td class:bx--viz-funnel-bars__track-cell={true} aria-hidden="true">
            <div class:bx--viz-funnel-bars__track={true}>
              {#if shape !== "tapered" && showDrop && i > 0 && stats.previousPct > stats.pct}
                <div class:bx--viz-funnel-bars__drop={true}></div>
              {/if}
              <div class:bx--viz-funnel-bars__bar={true}></div>
            </div>
          </td>
          <td class:bx--viz-funnel-bars__value={true}>
            <slot
              name="value"
              {stage}
              {stats}
              {index}
              formattedValue={formatValue(stats.value)}
            >
              <bdi>{formatValue(stats.value)}</bdi>
            </slot>
          </td>
          {#if showStep}
            <td class:bx--viz-funnel-bars__rate={true}>
              <slot name="rate" {stage} {stats} {index} kind="step">
                {percent(stats.stepRate)}
              </slot>
            </td>
          {/if}
          {#if showOverall}
            <td class:bx--viz-funnel-bars__rate={true}>
              <slot name="rate" {stage} {stats} {index} kind="overall">
                {percent(stats.overallRate)}
              </slot>
            </td>
          {/if}
          {#if showDuration}
            <td class:bx--viz-funnel-bars__duration={true}>
              {#if i > 0 && typeof stage.medianDurationMs === "number" && Number.isFinite(stage.medianDurationMs)}
                {formatDuration(stage.medianDurationMs, {
                  locale: effectiveLocale,
                })}
              {/if}
            </td>
          {/if}
          {#if showChange}
            <td class:bx--viz-funnel-bars__drop-label={true}>
              {#if highlighted}
                <WarningAltFilled class="bx--viz-funnel-bars__highlight-icon" />
                <span class:bx--visually-hidden={true}>{highlightText}</span>
              {/if}
              {#if showDrop && stats.dropPct}
                <bdi>{percent(-stats.dropPct)}</bdi>
              {/if}
            </td>
          {/if}
        </tr>
      {/each}
    {/if}
  </tbody>
  {#if ready && scale !== "linear"}
    <!-- The caption says it too. -->
    <tfoot aria-hidden="true">
      <tr>
        <td class:bx--viz-funnel-bars__note={true} colspan={columnCount}>
          {notToScaleText}
        </td>
      </tr>
    </tfoot>
  {/if}
</table>
