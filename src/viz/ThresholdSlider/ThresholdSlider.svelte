<script>
  /**
   * @typedef {object} ThresholdSliderMark
   * @property {number} x
   * @property {string} [text] - Shown on hover
   * @event {number} input - The limit moved.
   * @event {number} change - The limit was let go.
   * @restProps {div}
   */

  /**
   * Specify how many cases there are, from edge to edge. The limit stands on
   * an edge. Bins can cover more or less than others, and each is drawn as
   * wide as the next.
   * @type {ReadonlyArray<import("../utils/bin.js").Bin>}
   */
  export let bins = [];

  /**
   * Specify the limit. A value between two edges shows at the closest one.
   * @bindable writable
   * @type {number | undefined}
   */
  export let value = undefined;

  /**
   * Specify the limit in use, a thin line while another one is tried.
   * @type {number | undefined}
   */
  export let from = undefined;

  /** Specify what screen readers read before `from`. */
  export let fromText = "In use";

  /**
   * Specify the side of the limit that is full: what it lets through.
   * @type {"above" | "below"}
   */
  export let side = "above";

  /**
   * Specify single cases that matter, such as mistakes.
   * @type {ReadonlyArray<ThresholdSliderMark>}
   */
  export let marks = [];

  /** Specify the label */
  export let labelText = "";

  /** Set to `true` to visually hide the label and the value */
  export let hideLabel = false;

  /**
   * Specify how the limit and the ticks are written: `Intl.NumberFormat`
   * options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the values written below. Defaults to the first and the last.
   * @type {ReadonlyArray<number> | undefined}
   */
  export let ticks = undefined;

  /**
   * Set to `"log"` to draw the height of a bar as the logarithm of its count,
   * when most cases are on one side.
   * @type {"linear" | "log"}
   */
  export let scale = "linear";

  /**
   * Specify the count of the tallest bar. Defaults to the highest count. Set
   * the same one on several sliders to compare their bars.
   * @type {number | undefined}
   */
  export let maxCount = undefined;

  /**
   * Specify the height of the bars.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to disable the slider */
  export let disabled = false;

  /** Set to `true` for a limit that can only be read */
  export let readonly = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify a name for the form value.
   * @type {string | undefined}
   */
  export let name = undefined;

  /** Set an id for the slider */
  export let id = useId("threshold-slider");

  /**
   * Obtain a reference to the input element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import { splitAriaNaming } from "../../utils/aria-naming.js";
  import { formReset } from "../../utils/form-reset.js";
  import { useId } from "../../utils/id-scope.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getLimitScale, nearestEdge, toShare } from "../utils/limit-scale.js";

  const localeContext = getLocaleContext();

  /** @type {import("svelte").EventDispatcher<{ input: number; change: number }>} */
  const dispatch = createEventDispatcher();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: ({ edges, cells } = getLimitScale(bins));
  $: index = nearestEdge(edges, value);
  $: limit = edges[index];
  $: steps = Math.max(edges.length - 1, 1);
  $: tallest = maxCount ?? Math.max(...cells.map((cell) => cell.count), 1);
  $: formatValue = resolveFormat(format ?? {}, effectiveLocale);
  $: valueText = limit === undefined ? "" : formatValue(limit);
  $: tickValues = ticks ?? (edges.length > 1 ? [edges[0], edges[steps]] : []);
  $: fromShare = from === undefined ? null : toShare(edges, from);
  // Naming and description belong on the input, not the wrapper.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));

  /**
   * @param {number} count
   * @param {number} max
   * @param {"linear" | "log"} scale
   * @returns {string}
   */
  function barHeight(count, max, scale) {
    const share =
      scale === "log" ? Math.log1p(count) / Math.log1p(max) : count / max;
    return `${Math.min(share, 1) * 100}%`;
  }

  /**
   * @param {number} x
   * @param {number | undefined} limit
   * @param {"above" | "below"} side
   */
  function isThrough(x, limit, side) {
    if (limit === undefined) return false;
    return side === "above" ? x >= limit : x < limit;
  }

  /**
   * The last bin holds its end too, so a case there is one of that bin.
   * @param {number} x
   * @param {ReadonlyArray<number>} edges
   */
  function inBin(x, edges) {
    return x === edges[edges.length - 1] ? (edges[edges.length - 2] ?? x) : x;
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  async function onInput(event) {
    value = edges[Number(event.currentTarget.value)];
    dispatch("input", value);
    await tick();
    showLimit();
  }

  // The page can keep the limit where it was, and a form's reset moves the
  // input alone.
  function showLimit() {
    if (ref) ref.value = String(index);
  }

  function onChange() {
    if (limit !== undefined) dispatch("change", limit);
  }
</script>

<div
  class:bx--viz-limit={true}
  class:bx--viz-limit--sm={size === "sm"}
  class:bx--viz-limit--lg={size === "lg"}
  class:bx--viz-limit--disabled={disabled}
  style:--bx-viz-limit={index / steps}
  {...wrapperProps}
>
  <div class:bx--viz-limit__head={true} class:bx--visually-hidden={hideLabel}>
    <svelte:element
      this={readonly ? "span" : "label"}
      for={readonly ? undefined : id}
      class:bx--viz-limit__label={true}
    >
      <slot name="labelChildren">{labelText}</slot>
    </svelte:element>
    <span
      class:bx--viz-limit__value={true}
      aria-hidden={readonly ? undefined : "true"}><bdi>{valueText}</bdi></span
    >
  </div>
  <div class:bx--viz-limit__plot={true}>
    <div class:bx--viz-limit__bars={true} aria-hidden="true">
      {#each cells as cell (cell.x0)}
        <span
          class:bx--viz-limit__bar={cell.count > 0}
          class:bx--viz-limit__bar--through={isThrough(cell.x0, limit, side)}
          style:block-size={cell.count > 0
            ? barHeight(cell.count, tallest, scale)
            : undefined}
        ></span>
      {/each}
    </div>
    {#if !readonly}
      <input
        bind:this={ref}
        type="range"
        {id}
        class:bx--viz-limit__input={true}
        min="0"
        max={edges.length > 1 ? steps : 0}
        step="1"
        value={index}
        {disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-valuetext={valueText}
        aria-describedby={[ariaDescribedBy, from !== undefined && `${id}-from`]
          .filter(Boolean)
          .join(" ") || undefined}
        use:formReset={showLimit}
        on:input={onInput}
        on:change={onChange}
        on:focus
        on:blur
        on:keydown
      />
    {/if}
    {#if fromShare !== null && from !== limit}
      <span
        class:bx--viz-limit__from={true}
        aria-hidden="true"
        style:--bx-viz-limit={fromShare}
      ></span>
    {/if}
    {#if limit !== undefined}
      <span
        class:bx--viz-limit__line={true}
        class:bx--viz-limit__line--readonly={readonly}
        aria-hidden="true"
      ></span>
    {/if}
    {#if marks.length > 0}
      <div class:bx--viz-limit__marks={true} aria-hidden="true">
        <!-- eslint-disable-next-line svelte/no-index-key -- two cases can be the same -->
        {#each marks as mark, i (i)}
          {@const share = toShare(edges, mark.x)}
          {#if share !== null}
            <span
              class:bx--viz-limit__mark={true}
              class:bx--viz-limit__mark--through={isThrough(
                inBin(mark.x, edges),
                limit,
                side,
              )}
              style:--bx-viz-limit={share}
              title={mark.text}
            ></span>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
  {#if tickValues.length > 0}
    <div class:bx--viz-limit__ticks={true} aria-hidden="true">
      {#each tickValues as tick (tick)}
        {@const share = toShare(edges, tick)}
        {#if share !== null}
          <span
            class:bx--viz-limit__tick={true}
            class:bx--viz-limit__tick--first={share === 0}
            class:bx--viz-limit__tick--last={share === 1}
            style:--bx-viz-limit={share}><bdi>{formatValue(tick)}</bdi></span
          >
        {/if}
      {/each}
    </div>
  {/if}
  {#if from !== undefined}
    <span id="{id}-from" class:bx--visually-hidden={true}
      >{fromText}: {formatValue(from)}</span
    >
  {/if}
  {#if name}
    <input
      type="hidden"
      {name}
      form={$$restProps.form}
      value={limit ?? ""}
      {disabled}
    />
  {/if}
</div>
