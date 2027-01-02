<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @event {{ item: import("../utils/shares.js").ShareItem<Id>; items: ReadonlyArray<import("../utils/shares.js").ShareItem<Id>> | null; value: number; share: number; pct: number; index: number; originalEvent: Event }} select Fires when a segment is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {div} */

  /**
   * Specify the parts, in drawing order.
   * @type {ReadonlyArray<import("../utils/shares.js").ShareItem<Id>>}
   */
  export let data = [];

  /**
   * Specify the accessible name. Each part and its share is appended to it.
   * Leave empty to mark the bar as decorative.
   */
  export let label = "";

  /**
   * Specify what the whole bar stands for, such as the size of a disk. The
   * parts then take their share of it and leave the rest of the track empty.
   * Defaults to the sum of the parts, which is also the least it can be.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify a name for what the parts leave of `max`, such as "Free". It is
   * listed after the parts.
   */
  export let restLabel = "";

  /**
   * Specify where the part labels go.
   * @type {"none" | "below"}
   */
  export let labels = "none";

  /**
   * Specify what is written next to each label.
   * @type {"value" | "percent"}
   */
  export let valueType = "percent";

  /**
   * Specify how values are written when `valueType` is `"value"`:
   * `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the most segments to draw. Parts past the limit fold into one
   * trailing segment, so sort by value first to fold the smallest.
   * @type {number | undefined}
   */
  export let maxSegments = undefined;

  /** Specify the label of the folded segment */
  export let otherLabel = "Other";

  /**
   * Specify the colors of the parts. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  /**
   * Specify the ids of the parts that matter. The rest turn gray.
   * @type {ReadonlyArray<Id> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to make segments selectable */
  export let selectable = false;

  /**
   * Specify the selected part id. The folded segment has the id `"other"`.
   * @type {Id | undefined}
   */
  export let selected = undefined;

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
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { formatShare, resolveFormat } from "../utils/format-compact.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { pressStrip } from "../utils/press-strip.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { shareParts } from "../utils/share-parts.js";
  import { getShares } from "../utils/shares.js";

  const localeContext = getLocaleContext();

  const pageColors = getPageColors();

  const dispatch = createEventDispatcher();

  let focusedIndex = 0;
  /** @type {null | import("../utils/press-strip.js").PressStripMark} */
  let held = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: shares = getShares(data, { maxSegments, otherLabel, whole: max });
  $: parts = shareParts(shares.segments, {
    palette,
    valueType,
    formatValue: resolveFormat(format, effectiveLocale),
    locale: effectiveLocale,
    pinned: $pageColors,
    highlight,
  });
  $: rest =
    shares.rest > 0 && restLabel
      ? {
          label: restLabel,
          text:
            valueType === "value"
              ? resolveFormat(format, effectiveLocale)(shares.rest)
              : formatShare(
                  shares.restShare,
                  shares.restRounded,
                  effectiveLocale,
                ),
        }
      : null;
  $: ready = !loading && !error && data.length > 0;
  $: list = [...parts, ...(rest ? [rest] : [])]
    .map((part) => `${part.label} ${part.text}`)
    .join(", ");
  $: name = [label, list].filter(Boolean).join(": ");
  $: hasSelection = selectable && parts.some((part) => part.id === selected);
  $: tabStopIndex = Math.min(focusedIndex, Math.max(parts.length - 1, 0));

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {(typeof parts)[number]} part
   * @param {Event} originalEvent
   */
  function select(part, originalEvent) {
    selected = selected === part.id ? undefined : part.id;
    focusedIndex = part.segment.index;
    dispatch("select", { ...part.segment, originalEvent });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-stacked-bar={true}
  class:bx--viz-stacked-bar--sm={size === "sm"}
  class:bx--viz-stacked-bar--lg={size === "lg"}
  class:bx--viz-stacked-bar--selectable={selectable}
  class:bx--viz-stacked-bar--has-selection={hasSelection}
  role={selectable || (label && !ready) ? "group" : label ? "img" : undefined}
  aria-label={(ready && !selectable && label ? name : label) || undefined}
  aria-hidden={selectable || label || labels === "below" || error
    ? undefined
    : "true"}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if loading}
    <div
      class:bx--viz-stacked-bar__skeleton={true}
      class:bx--skeleton__placeholder={true}
    ></div>
    {#if labels === "below"}
      <SkeletonText noMargin width="60%" />
    {/if}
  {:else if error}
    <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
      <slot name="error">{errorText}</slot>
    </div>
  {:else if data.length === 0}
    <div class:bx--viz-state={true}>
      <slot name="empty">{emptyText}</slot>
    </div>
  {:else}
    <div
      class:bx--viz-stacked-bar__track={true}
      class:bx--viz-press-strip={selectable}
      aria-hidden={selectable || label ? undefined : "true"}
      use:rovingButtons={{
        enabled: selectable,
        selector: ".bx--viz-stacked-bar__segment",
        orientation: "horizontal",
        getActiveIndex: () => tabStopIndex,
        onMove: moveTo,
      }}
      use:pressStrip={{
        enabled: selectable,
        selector: ".bx--viz-stacked-bar__segment",
        onHold: (mark) => (held = mark),
        onPress: (index, event) => select(parts[index], event),
      }}
    >
      {#each parts as part, i (part.id)}
        {#if selectable}
          <button
            type="button"
            class:bx--viz-stacked-bar__segment={true}
            class:bx--viz-stacked-bar__segment--selected={part.id === selected}
            class:bx--viz-stacked-bar__segment--empty={part.segment.value === 0}
            tabindex={i === tabStopIndex ? 0 : -1}
            aria-pressed={part.id === selected}
            aria-label="{part.label} {part.text}"
            style:--bx-viz-pct={part.segment.pct}
            style:--bx-viz-color={part.color}
            on:click={(event) => select(part, event)}
            on:focus={() => (focusedIndex = i)}
          ></button>
        {:else}
          <span
            class:bx--viz-stacked-bar__segment={true}
            class:bx--viz-stacked-bar__segment--empty={part.segment.value === 0}
            style:--bx-viz-pct={part.segment.pct}
            style:--bx-viz-color={part.color}
          ></span>
        {/if}
      {/each}
      {#if shares.rest > 0}
        <span
          class:bx--viz-stacked-bar__rest={true}
          style:--bx-viz-pct={shares.restShare * 100}
        ></span>
      {/if}
      {#if held}
        <span
          class:bx--viz-press-label={true}
          aria-hidden="true"
          style:--bx-viz-press={held.x}>{held.label}</span
        >
      {/if}
    </div>
    {#if labels === "below"}
      <ul
        class:bx--viz-stacked-bar__legend={true}
        aria-hidden={selectable && !rest ? "true" : undefined}
      >
        {#each parts as part (part.id)}
          <li
            class:bx--viz-stacked-bar__item={true}
            class:bx--viz-stacked-bar__item--selected={selectable &&
              part.id === selected}
            style:--bx-viz-color={part.color}
          >
            <span class:bx--viz-stacked-bar__swatch={true}></span>
            <bdi class:bx--viz-stacked-bar__label={true}>{part.label}</bdi>
            <span class:bx--viz-stacked-bar__value={true}
              ><bdi>{part.text}</bdi></span
            >
          </li>
        {/each}
        {#if rest}
          <li class:bx--viz-stacked-bar__item={true}>
            <span
              class:bx--viz-stacked-bar__swatch={true}
              class:bx--viz-stacked-bar__swatch--rest={true}
            ></span>
            <bdi class:bx--viz-stacked-bar__label={true}>{rest.label}</bdi>
            <span class:bx--viz-stacked-bar__value={true}
              ><bdi>{rest.text}</bdi></span
            >
          </li>
        {/if}
      </ul>
    {/if}
  {/if}
</div>
