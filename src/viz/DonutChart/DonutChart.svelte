<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ slice: import("./donut-geometry.js").DonutSlice<T>; originalEvent: Event }} select Fires when a slice is activated by click or keyboard. Requires `selectable`.
   * @event {import("./donut-geometry.js").DonutSlice<T> | null} hover Fires when the pointer or focus enters a slice or its legend entry, and with `null` when it leaves.
   */

  /**
   * @slot {{ total: number; formattedTotal: string; active: import("./donut-geometry.js").DonutSlice<T> | null }} - What the hole holds. `active` is the slice under the pointer or with focus.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows. Rows that share a category are summed, and a value
   * below zero counts as zero.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the value from a row: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let value;

  /**
   * Specify how to read the category from a row: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let category;

  /** Specify the title, shown as the caption */
  export let title = "";

  /**
   * Specify the most slices to draw. The smallest categories past the limit
   * fold into one neutral slice.
   */
  export let maxSlices = 6;

  /** Specify the label of the folded slice */
  export let otherLabel = "Other";

  /**
   * Specify the slice order. `"value"` puts the largest first; `"none"`
   * keeps categories in the order of the rows.
   * @type {"none" | "value"}
   */
  export let sort = "value";

  /** Specify the diameter, in pixels */
  export let diameter = 200;

  /**
   * Specify the size of the hole as a share of the radius.
   * Set to `0` for a pie.
   */
  export let innerRadius = 0.6;

  /**
   * Specify what the hole holds when the default slot is empty: the
   * total, or nothing.
   * @type {"total" | "none"}
   */
  export let center = "total";

  /**
   * Set to `false` to hide the legend. It stays for screen readers, and in
   * view when `selectable`.
   */
  export let legend = true;

  /**
   * Specify where the legend goes.
   * @type {"right" | "bottom"}
   */
  export let legendPosition = "right";

  /**
   * Specify what the legend writes for each slice.
   * @type {"value" | "percent" | "both"}
   */
  export let valueType = "percent";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the slices. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  /**
   * Specify the categories that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify a fixed color per category.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `true` to make slices selectable */
  export let selectable = false;

  /**
   * Specify the selected category. The folded slice is `"other"`.
   * @type {string | null}
   */
  export let selected = null;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `data` */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { toAccessor } from "../utils/accessor.js";
  import { formatShare, resolveFormat } from "../utils/format-compact.js";
  import { contextColors, getPageColors } from "../utils/page-colors.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { buildDonut } from "./donut-geometry.js";

  const localeContext = getLocaleContext();

  const pageColors = getPageColors();

  const dispatch = createEventDispatcher();

  /** @type {string | null} */
  let activeKey = null;
  let focusedIndex = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: valueOf = toAccessor(value);
  $: categoryOf = toAccessor(category);
  $: pinned = { ...$pageColors, ...colors };
  $: grays = contextColors(
    data.map((row, i) => String(categoryOf(row, i))),
    highlight,
    pinned,
  );
  // Depends on the data and geometry props only, so hover never rebuilds it.
  $: donut = buildDonut(data, {
    value: valueOf,
    category: categoryOf,
    maxSlices,
    otherLabel,
    sort: sort !== "none",
    diameter,
    innerRadius,
    palette,
    colors: { ...pinned, ...grays },
  });
  $: hole = Math.min(Math.max(innerRadius, 0), 0.95);
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: texts = donut.slices.map((slice) => {
    const share = formatShare(slice.share, slice.rounded, effectiveLocale);
    if (valueType === "percent") return share;
    const amount = formatValue(slice.value);
    return valueType === "value" ? amount : `${amount} (${share})`;
  });
  $: active = donut.slices.find((slice) => slice.key === activeKey) ?? null;
  $: chosen = selectable
    ? (donut.slices.find((slice) => slice.id === selected) ?? null)
    : null;
  $: emphasis = (active ?? chosen)?.key ?? null;
  $: tabStopIndex = Math.min(
    focusedIndex,
    Math.max(donut.slices.length - 1, 0),
  );

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /** @param {import("./donut-geometry.js").DonutSlice<T> | null} slice */
  function setActive(slice) {
    const next = slice?.key ?? null;
    if (next === activeKey) return;
    activeKey = next;
    dispatch("hover", slice);
  }

  /**
   * @param {import("./donut-geometry.js").DonutSlice<T>} slice
   * @param {Event} originalEvent
   */
  function select(slice, originalEvent) {
    if (!selectable) return;
    selected = selected === slice.id ? null : slice.id;
    focusedIndex = donut.slices.indexOf(slice);
    dispatch("select", { slice, originalEvent });
  }
</script>

<figure
  bind:this={ref}
  class:bx--viz-donut={true}
  class:bx--viz-donut--bottom={legendPosition === "bottom"}
  class:bx--viz-donut--selectable={selectable}
  class:bx--viz-donut--emphasis={emphasis !== null}
  aria-busy={loading ? "true" : undefined}
  style:--bx-viz-diameter="{diameter}px"
  {...$$restProps}
>
  {#if title}
    <figcaption class:bx--viz-chart__title={true}>{title}</figcaption>
  {/if}
  <div class:bx--viz-donut__body={true}>
    {#if loading}
      <div
        class:bx--viz-donut__box={true}
        class:bx--skeleton__placeholder={true}
        style:--bx-viz-hole="{hole * 100}%"
      ></div>
      <div class:bx--viz-donut__legend={true} aria-hidden="true">
        <SkeletonText paragraph lines={4} width="75%" />
      </div>
    {:else if error}
      <div
        class:bx--viz-donut__box={true}
        class:bx--viz-state={true}
        class:bx--viz-state--error={true}
      >
        <slot name="error">{errorText}</slot>
      </div>
    {:else if data.length === 0}
      <div class:bx--viz-donut__box={true} class:bx--viz-state={true}>
        <slot name="empty">{emptyText}</slot>
      </div>
    {:else}
      <div class:bx--viz-donut__plot={true}>
        <!-- The legend lists every slice with its value, and is the way to
             pick one without a pointer. -->
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <svg
          class:bx--viz-donut__svg={true}
          viewBox="0 0 {diameter} {diameter}"
          width={diameter}
          height={diameter}
          aria-hidden="true"
          focusable="false"
          on:mouseleave={() => setActive(null)}
        >
          {#if donut.total === 0}
            <circle
              class:bx--viz-donut__track={true}
              cx={diameter / 2}
              cy={diameter / 2}
              r={(diameter / 4) * (1 + hole)}
              stroke-width={(diameter / 2) * (1 - hole)}
            />
          {/if}
          {#each donut.slices as slice (slice.key)}
            {#if slice.d}
              <path
                class:bx--viz-donut__slice={true}
                class:bx--viz-donut__slice--active={slice.key === emphasis}
                d={slice.d}
                style:--bx-viz-color={slice.color}
                on:mouseenter={() => setActive(slice)}
                on:click={(event) => select(slice, event)}
              />
            {/if}
          {/each}
        </svg>
        {#if hole > 0 && ($$slots.default || center === "total")}
          <div class:bx--viz-donut__center={true}>
            <slot
              total={donut.total}
              formattedTotal={formatValue(donut.total)}
              {active}
            >
              <bdi class:bx--viz-donut__total={true}
                >{formatValue(donut.total)}</bdi
              >
            </slot>
          </div>
        {/if}
      </div>
      <ul
        class:bx--viz-donut__legend={true}
        class:bx--visually-hidden={!legend && !selectable}
        use:rovingButtons={{
          enabled: selectable,
          selector: ".bx--viz-donut__key",
          orientation: "vertical",
          getActiveIndex: () => tabStopIndex,
          onMove: moveTo,
        }}
      >
        {#each donut.slices as slice, i (slice.key)}
          <li
            class:bx--viz-donut__item={true}
            class:bx--viz-donut__item--active={slice.key === emphasis}
            style:--bx-viz-color={slice.color}
            on:mouseenter={() => setActive(slice)}
            on:mouseleave={() => setActive(null)}
          >
            {#if selectable}
              <button
                type="button"
                class:bx--viz-donut__key={true}
                tabindex={i === tabStopIndex ? 0 : -1}
                aria-pressed={slice.key === chosen?.key}
                on:click={(event) => select(slice, event)}
                on:focus={() => {
                  focusedIndex = i;
                  setActive(slice);
                }}
                on:blur={() => setActive(null)}
              >
                <span class:bx--viz-donut__swatch={true}></span>
                <span class:bx--viz-donut__label={true} use:overflowTitle
                  >{slice.label}</span
                >
                <span class:bx--viz-donut__value={true}
                  ><bdi>{texts[i]}</bdi></span
                >
              </button>
            {:else}
              <span class:bx--viz-donut__key={true}>
                <span class:bx--viz-donut__swatch={true}></span>
                <span class:bx--viz-donut__label={true} use:overflowTitle
                  >{slice.label}</span
                >
                <span class:bx--viz-donut__value={true}
                  ><bdi>{texts[i]}</bdi></span
                >
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</figure>
