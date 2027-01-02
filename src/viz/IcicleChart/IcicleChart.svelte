<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("../utils/partition.js").PartitionItem<T> | null} hover Fires when the pointer or a key moves to another block, and with `null` when it leaves.
   * @event {import("../utils/partition.js").PartitionItem<T> & { originalEvent: Event }} select Fires when a block is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   */

  /**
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
   * of its branch, which starts just under the top.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the id of the node to start from. The nodes above it stay at full
   * width, as steps back up. Set it from the `select` event to go into a node.
   * @type {string | number | null}
   */
  export let root = null;

  /**
   * Specify how many levels to draw below the top, or below `root`.
   * @type {number | undefined}
   */
  export let maxDepth = undefined;

  /**
   * Specify which way the tree grows.
   * @type {"down" | "up"}
   */
  export let direction = "down";

  /**
   * Specify the order of the children of a node: that of the data, or the
   * largest first.
   * @type {"none" | "value"}
   */
  export let sort = "none";

  /** Specify the height of a level, in pixels */
  export let rowHeight = 28;

  /**
   * Specify how many levels the chart leaves room for while it has no data,
   * so it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

  /**
   * Specify what a block has after its name.
   * @type {"value" | "percent" | "none"}
   */
  export let valueType = "value";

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

  /**
   * Set to `true` or `false` to show or hide the legend, which shows and hides
   * the branches. By default, it shows when a branch has no room for its name.
   * @type {boolean | undefined}
   */
  export let legend = undefined;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /**
   * Specify the ids of the hidden branches, or the hidden groups. The last
   * one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /** Set to `true` to make blocks selectable */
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

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartBlocks from "../Chart/ChartBlocks.svelte";
  import { PART_WORDS } from "../utils/describe-parts.js";
  import { fitText } from "../utils/fit-text.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import { toggleHidden } from "../utils/group-legend.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { onColor } from "../utils/tokens.js";
  import { largestPart, treeParts } from "../utils/tree-parts.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  /** Half of the line between two blocks. */
  const LINE = 1;
  const PADDING = 14;
  /** The tallest a level gets when the chart fills the screen. */
  const MAX_ROW = 64;

  let measured = 0;
  /** @type {import("../utils/label-measure.js").LabelMeasure | undefined} */
  let widthOf;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: width = measured || 640;
  $: hiddenKeys = new Set(hidden.map(String));
  // Depends on the data and the options only, so hover never lays the blocks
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
  $: ({ nodes, keys, groups } = tree);
  $: levels = nodes.length > 0 ? tree.depth + 1 : placeholderRows;
  $: row = Math.max(rowHeight, Math.min(MAX_ROW, room / levels));
  $: write = resolveFormat(format, effectiveLocale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale: effectiveLocale, digits: 0 });
  $: blocks = nodes.map(({ item, x0, x1, color, path }) => {
    const text = write(item.value);
    const share = writeShare(item.share);
    // The chart lines up with its title, so its outer edges have no line.
    const from = (x0 / 100) * width + (x0 > 0 ? LINE : 0);
    const to = (x1 / 100) * width - (x1 < 100 - 1e-6 ? LINE : 0);
    const level = direction === "up" ? tree.depth - item.depth : item.depth;
    return {
      id: item.id,
      name: item.label,
      text: { value: text, percent: share, none: "" }[valueType],
      value: text,
      share,
      path,
      x: from,
      y: level * row + LINE,
      width: Math.max(0.5, to - from),
      height: row - 2 * LINE,
      color,
      on: onColor(color),
    };
  });
  $: isLegendShown =
    legend ??
    (group !== undefined ||
      hidden.length > 0 ||
      blocks.some(
        (block) =>
          keys.includes(block.id) &&
          fitText(block.name, "", block.width - PADDING, false, widthOf)
            .name === "",
      ));
  $: words = { ...PART_WORDS, ...(typeof summary === "object" && summary) };
  $: size = words.size(blocks.length, write(tree.total), effectiveLocale);
  $: largest = largestPart(tree);
  $: headers = {
    label: "Name",
    level: "Level",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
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
</script>

<ChartBlocks
  bind:ref
  bind:view
  bind:widthOf
  {blocks}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={blocks.length === 0}
  {width}
  height={levels * row}
  {selectable}
  {selected}
  selectedLabel={words.selected}
  {size}
  summary={summary && largest
    ? `${size} ${words.largest(largest.label, write(largest.value))}`
    : ""}
  groups={isLegendShown ? groups : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    rows: blocks.map((block, i) => ({
      key: block.id,
      name: block.name,
      cells: [String(nodes[i].item.depth + 1), block.value, block.share],
    })),
  })}
  read={() => ({
    columns,
    rows: nodes.map(({ item }) => [
      item.label,
      item.depth + 1,
      item.value,
      item.share,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : nodes[index].item)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartBlocks>
