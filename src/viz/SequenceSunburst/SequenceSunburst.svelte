<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ path: string[]; step: string; depth: number; value: number; share: number; stopped: number; rows: T[] } | null} hover Fires when the pointer or a key moves to another step, and with `null` when it leaves. `stopped` is how many went no further.
   * @event {{ path: string[]; step: string; depth: number; value: number; share: number; stopped: number; rows: T[]; originalEvent: Event }} select Fires when a step is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a step is shown or hidden.
   */

  /**
   * @slot {{ total: number; formattedTotal: string }} - What the hole shows, in place of `rootLabel` and the total.
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the ways that people took, one row each or one row per way.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the steps of a way, in order: a property name or a
   * function. A text is split by `separator`.
   * @type {(keyof T & string) | ((row: T, index: number) => ReadonlyArray<string | number> | string | null | undefined)}
   */
  export let steps;

  /**
   * Specify how to read how many took the way of a row. Defaults to one.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let value = undefined;

  /** Specify what is between two steps, in a text of them and in `selected` */
  export let separator = "/";

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify the name of the center, which stands for all ways */
  export let rootLabel = "All";

  /**
   * Specify how many rings to draw.
   * @type {number | undefined}
   */
  export let maxDepth = undefined;

  /** Specify the diameter in pixels. A narrower place makes it smaller */
  export let diameter = 320;

  /** Specify the hole in the middle as a share of the radius */
  export let innerRadius = 0.3;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the steps: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per step.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `false` to hide the legend, which shows and hides the steps */
  export let legend = true;

  /**
   * Specify where the legend sits: beside the rings with how many came to each
   * step, or below them.
   * @type {"right" | "bottom"}
   */
  export let legendPosition = "right";

  /** Specify the accessible name of the legend */
  export let legendLabel = "Steps";

  /**
   * Specify the hidden steps. A way with one of them is left out. The last
   * step that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Set to `true` to show the way to the step under the pointer above the
   * chart too, not only in the tooltip. Without one, it shows the way to the
   * selected step.
   */
  export let trail = false;

  /**
   * Specify what the trail says after the way.
   * @type {(share: string, total: string) => string}
   */
  export let trailLabel = (share, total) => `${share} of ${total}`;

  /** Set to `true` to make steps selectable */
  export let selectable = false;

  /**
   * Specify the selected step, as the way to it joined by `separator`.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Override the headers of the table and of the CSV file.
   * @type {{ way?: string; value?: string; share?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-parts.js").PartWords>}
   */
  export let summary = true;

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

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartRings from "../Chart/ChartRings.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { SEQUENCE_WORDS } from "../utils/describe-parts.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { toggleHidden } from "../utils/group-legend.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { onColor } from "../utils/tokens.js";
  import { largestPart, treeParts } from "../utils/tree-parts.js";
  import { sequenceTree } from "./sequence-tree.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  /** Index of the step under the pointer or the keys, or -1. */
  let active = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: hiddenKeys = new Set(hidden.map(String));
  // Depends on the data and the options only, so hover never lays the rings
  // out again.
  $: sequence = sequenceTree(data, {
    steps: toAccessor(steps),
    value: value === undefined ? undefined : toAccessor(value),
    separator,
    hidden: hiddenKeys,
  });
  $: tree = treeParts(sequence, {
    id: "id",
    parent: "parent",
    value: "value",
    label: "step",
    group: "step",
    root: null,
    maxDepth,
    hidden: hiddenKeys,
    listed: new Set(
      sequence
        .filter(({ path }) => path.length <= (maxDepth ?? path.length))
        .map(({ step }) => step),
    ),
    palette,
    pinned: { ...$pageColors, ...colors },
  });
  $: ({ keys, groups } = tree);
  $: nodes = tree.nodes.filter(({ item }) => item.depth > 0);
  $: write = resolveFormat(format, effectiveLocale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale: effectiveLocale, digits: 0 });
  $: parts = nodes.map(({ item, x0, x1, key, color, path }) => ({
    id: item.id,
    parent: item.parent,
    name: item.label,
    value: write(item.value),
    share: writeShare(item.share),
    path,
    key,
    color,
    ring: item.depth - 1,
    x0,
    x1,
  }));
  $: words = { ...SEQUENCE_WORDS, ...(typeof summary === "object" && summary) };
  $: size = words.size(parts.length, write(tree.total), effectiveLocale);
  $: largest = largestPart(tree);
  $: headers = {
    way: "Way",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
  $: columns = [headers.way, headers.value, headers.share];
  $: ways = nodes.map(({ item }) => item.datum.path.join(" \u203a "));
  $: chosen = selectable
    ? nodes.find(({ item }) => item.id === selected)
    : undefined;
  $: current = nodes[active] ?? chosen;

  /** @param {number} index */
  function detail(index) {
    const { depth, share, datum } = nodes[index].item;
    const { path, step, value: count, stopped, rows } = datum;
    return { path, step, depth, value: count, share, stopped, rows };
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const { id } = nodes[index].item;
    selected = selected === id ? null : id;
    dispatch("select", { ...detail(index), originalEvent });
  }

  /**
   * @param {string} key
   * @param {boolean} isolate
   */
  function toggle(key, isolate) {
    const next = toggleHidden(keys, hidden, key, isolate);
    hidden = next.hidden;
    for (const change of next.changes) dispatch("legend:toggle", change);
  }
</script>

<ChartRings
  bind:ref
  bind:view
  {parts}
  center={{ name: rootLabel, value: write(tree.total) }}
  hasCenterSlot={$$slots.default}
  {diameter}
  {innerRadius}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={parts.length === 0}
  {selectable}
  {selected}
  selectedLabel={words.selected}
  {size}
  summary={summary && largest
    ? `${size} ${words.largest(largest.label, write(largest.value))}`
    : ""}
  beside={legend && legendPosition === "right"}
  groups={legend
    ? groups.map(({ amount, ...shown }) => ({
        ...shown,
        value: amount === undefined ? "" : write(amount),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    rows: parts.map((part, i) => ({
      key: part.id,
      name: ways[i],
      cells: [part.value, part.share],
    })),
  })}
  read={() => ({
    columns,
    rows: nodes.map(({ item }, i) => [ways[i], item.value, item.share]),
  })}
  {...$$restProps}
  on:hover={({ detail: { index } }) => {
    active = index;
    dispatch("hover", index < 0 ? null : detail(index));
  }}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <svelte:fragment slot="above">
    {#if trail}
      <!-- The slider says the same. -->
      <div class:bx--viz-rings-trail={true} aria-hidden="true">
        {#if current}
          <div class:bx--viz-rings-trail__way={true}>
            {#each current.item.datum.path as step, i (`${i}/${step}`)}
              {@const isLast = i === current.item.depth - 1}
              <span
                class:bx--viz-rings-trail__step={true}
                class:bx--viz-rings-trail__step--last={isLast}
                style:--bx-viz-color={isLast ? current.color : undefined}
                style:--bx-viz-on={isLast ? onColor(current.color) : undefined}
                >{step}</span
              >
            {/each}
          </div>
          <span class:bx--viz-rings-trail__share={true}
            ><bdi
              >{trailLabel(
                writeShare(current.item.share),
                write(tree.total),
              )}</bdi
            ></span
          >
        {/if}
      </div>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="center">
    <slot total={tree.total} formattedTotal={write(tree.total)} />
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartRings>
