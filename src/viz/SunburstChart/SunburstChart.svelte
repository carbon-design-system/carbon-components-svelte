<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("../utils/partition.js").PartitionItem<T> | null} hover Fires when the pointer or a key moves to another arc, and with `null` when it leaves.
   * @event {import("../utils/partition.js").PartitionItem<T> & { originalEvent: Event }} select Fires when an arc is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   */

  /**
   * @slot {{ center: { id: string; label: string; value: number } | null; total: number; formattedTotal: string }} - What the hole shows, in place of the name and the value of the node in the center.
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the nodes of the tree, one row each.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the id of a node: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the id of the node above. A node without one is at
   * the top.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined)}
   */
  export let parent;

  /**
   * Specify how to read the value of a node. A node without one is worth what
   * its children add up to. What it is worth beyond them stays empty.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify how to read the name of a node. Defaults to its id.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read what colors a node. By default, a node has the color
   * of its branch, which starts at the first ring, and each ring is lighter
   * than the one inside of it.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the id of the node in the center, which is then a button to the
   * node above it. Set it from the `select` event to go into a node.
   * @type {string | number | null}
   */
  export let root = null;

  /**
   * Specify how many rings to draw.
   * @type {number | undefined}
   */
  export let maxDepth = undefined;

  /**
   * Specify the order of the children of a node: that of the data, or the
   * largest first.
   * @type {"none" | "value"}
   */
  export let sort = "none";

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
   * Specify the colors of the branches: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per branch, by its id or its name, or per `group`.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `false` to hide the legend, which shows and hides the branches */
  export let legend = true;

  /**
   * Specify where the legend sits: beside the rings with the value of each
   * branch, or below them.
   * @type {"right" | "bottom"}
   */
  export let legendPosition = "right";

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /**
   * Specify the ids of the hidden branches, or the hidden groups. The last
   * one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Specify the accessible name of the button in the center. Its argument is
   * the name of the node above, or an empty string for all of them.
   * @type {(name: string) => string}
   */
  export let upLabel = (name) => (name ? `Up to ${name}` : "Up");

  /** Set to `true` to make arcs selectable */
  export let selectable = false;

  /**
   * Specify the id of the selected node.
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
   * @type {{ label?: string; level?: string; value?: string; share?: string }}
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

  import { createEventDispatcher, tick } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartRings from "../Chart/ChartRings.svelte";
  import { PART_WORDS } from "../utils/describe-parts.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { toggleHidden } from "../utils/group-legend.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { largestPart, treeParts } from "../utils/tree-parts.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: hiddenKeys = new Set(hidden.map(String));
  // Depends on the data and the options only, so hover never lays the rings
  // out again.
  $: tree = treeParts(data, {
    id,
    parent,
    value,
    label,
    group,
    root,
    sort,
    maxDepth,
    hidden: hiddenKeys,
    palette,
    pinned: { ...$pageColors, ...colors },
  });
  $: ({ keys, groups } = tree);
  $: top = tree.hasTop
    ? tree.nodes.find(({ item }) => item.depth === tree.ancestors)
    : undefined;
  $: above = top && tree.nodes.find(({ item }) => item.id === top.item.parent);
  /** The chart starts from the only top on its own. */
  $: next =
    above && (above.item.depth > 0 || !tree.isAlone) ? above.item.id : null;
  $: isInside = tree.ancestors > 0 || (top !== undefined && !tree.isAlone);
  $: inner = tree.ancestors + (top ? 1 : 0);
  $: nodes = tree.nodes.filter(
    ({ item }) =>
      item.depth >= inner &&
      (maxDepth === undefined || item.depth < inner + maxDepth),
  );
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
    ring: item.depth - inner,
    x0,
    x1,
  }));
  $: center = top
    ? { id: top.item.id, label: top.item.label, value: top.item.value }
    : null;
  $: words = { ...PART_WORDS, ...(typeof summary === "object" && summary) };
  // A part with nothing below it stands in the center alone.
  $: isBare = parts.length === 0;
  $: size =
    isBare && center
      ? `${center.label}: ${write(center.value)}`
      : words.size(parts.length, write(tree.total), effectiveLocale);
  $: largest = largestPart(tree);
  $: headers = {
    label: "Name",
    level: "Level",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
  $: listed = isBare && top ? [top] : nodes;
  $: levelOf = (/** @type {{ depth: number }} */ { depth }) =>
    Math.max(1, depth - inner + 1);
  $: columns = [headers.label, headers.level, headers.value, headers.share];

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const { item } = nodes[index];
    selected = selected === item.id ? null : item.id;
    dispatch("select", { ...item, originalEvent });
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

  async function goUp() {
    root = next;
    await tick();
    // At the top the button is gone, so the focus goes to the chart.
    if (!isInside) ref?.querySelector("input")?.focus();
  }
</script>

<ChartRings
  bind:ref
  bind:view
  {parts}
  center={{
    name: center ? center.label : "",
    value: write(tree.total),
  }}
  up={isInside && top
    ? `${top.item.label}, ${write(tree.total)}, ${upLabel(above ? above.item.label : "")}`
    : ""}
  hasCenterSlot={$$slots.default}
  faded={group === undefined}
  {diameter}
  {innerRadius}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={tree.total === 0}
  {selectable}
  {selected}
  selectedLabel={words.selected}
  {size}
  summary={summary && largest && !isBare
    ? `${size} ${words.largest(largest.label, write(largest.value))}`
    : ""}
  beside={legend && groups.length > 0 && legendPosition === "right"}
  groups={legend && groups.length > 0
    ? groups.map(({ amount, ...shown }) => ({
        ...shown,
        value: amount === undefined ? "" : write(amount),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    rows: listed.map(({ item }) => ({
      key: item.id,
      name: item.label,
      cells: [String(levelOf(item)), write(item.value), writeShare(item.share)],
    })),
  })}
  read={() => ({
    columns,
    rows: listed.map(({ item }) => [
      item.label,
      levelOf(item),
      item.value,
      item.share,
    ]),
  })}
  {...$$restProps}
  on:up={goUp}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : nodes[index].item)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <svelte:fragment slot="center">
    <slot {center} total={tree.total} formattedTotal={write(tree.total)} />
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartRings>
