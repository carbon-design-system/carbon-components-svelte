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
  import ChartBlocks from "../Chart/ChartBlocks.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { PART_WORDS } from "../utils/describe-parts.js";
  import { fitText } from "../utils/fit-text.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import {
    branchAccessor,
    colorGroups,
    dropGroups,
    listGroups,
    nextHidden,
  } from "../utils/group-legend.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { partition } from "../utils/partition.js";
  import { onColor } from "../utils/tokens.js";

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

  $: width = measured || 640;
  $: idOf = toAccessor(id);
  $: parentOf = toAccessor(parent);
  $: labelOf = toAccessor(label ?? id);
  $: groupOf =
    group === undefined
      ? branchAccessor(data, idOf, parentOf, root)
      : toAccessor(group);
  $: names = new Map(
    data.map((row, i) => [String(idOf(row, i)), String(labelOf(row, i))]),
  );
  $: nameOf = (/** @type {string} */ key) =>
    group === undefined ? (names.get(key) ?? key) : key;
  $: keys = listGroups(data, groupOf);
  $: groupColors = colorGroups(
    keys,
    palette,
    { ...$pageColors, ...colors },
    nameOf,
  );
  $: hiddenKeys = new Set(hidden.map(String));
  // Depends on the data and the options only, so hover never lays the blocks
  // out again.
  $: tree = partition(
    dropGroups(data, groupOf, hiddenKeys, { id: idOf, parent: parentOf }),
    {
      id: idOf,
      parent: parentOf,
      value: toAccessor(value),
      label: labelOf,
      sort,
      root: root ?? undefined,
      maxDepth,
    },
  );
  $: nodes = tree.nodes.filter((node) => node.value > 0);
  $: levels = nodes.length > 0 ? tree.depth + 1 : placeholderRows;
  $: row = Math.max(rowHeight, Math.min(MAX_ROW, room / levels));
  $: write = resolveFormat(format, locale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale, digits: 0 });
  $: paths = pathsOf(nodes);
  $: blocks = nodes.map((node) => {
    const color = groupColors.get(groupKey(node, groupOf));
    const text = write(node.value);
    const share = writeShare(node.share);
    // The chart lines up with its title, so its outer edges have no line.
    const from = (node.x0 / 100) * width + (node.x0 > 0 ? LINE : 0);
    const to = (node.x1 / 100) * width - (node.x1 < 100 - 1e-6 ? LINE : 0);
    const level = direction === "up" ? tree.depth - node.depth : node.depth;
    return {
      id: node.id,
      name: node.label,
      text: { value: text, percent: share, none: "" }[valueType],
      value: text,
      share,
      path: (paths.get(node.id) ?? []).slice(0, -1),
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
  $: size = words.size(blocks.length, write(tree.total));
  $: largest = largestOf(nodes, tree.ancestors);
  $: headers = {
    label: "Name",
    level: "Level",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
  $: columns = [headers.label, headers.level, headers.value, headers.share];

  /**
   * @param {import("../utils/partition.js").PartitionNode<T>} node
   * @param {(row: T, index: number) => unknown} read
   */
  function groupKey(node, read) {
    return String(read(node.datum, node.index) ?? "");
  }

  /**
   * The names from the top down to each node. The top has none, as it is above
   * them all.
   * @param {ReadonlyArray<import("../utils/partition.js").PartitionNode<T>>} all
   */
  function pathsOf(all) {
    /** @type {Map<string, string[]>} */
    const found = new Map();
    // A node comes after the ones above it.
    for (const node of all) {
      const up = found.get(node.parent ?? "");
      found.set(node.id, up ? [...up, node.label] : []);
    }
    return found;
  }

  /**
   * The largest child of the node the chart starts from.
   * @param {ReadonlyArray<import("../utils/partition.js").PartitionNode<T>>} all
   * @param {number} top
   */
  function largestOf(all, top) {
    const tops = all.filter((node) => node.depth === top);
    const branches =
      tops.length === 1 ? all.filter((node) => node.depth === top + 1) : tops;
    return branches.reduce(
      (most, node) => (most && most.value >= node.value ? most : node),
      branches[0],
    );
  }

  /** @param {number} index */
  function detail(index) {
    const {
      x0: _x0,
      x1: _x1,
      children: _children,
      ancestor: _ancestor,
      ...item
    } = nodes[index];
    return item;
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const item = detail(index);
    selected = selected === item.id ? null : item.id;
    dispatch("select", { ...item, originalEvent });
  }

  /**
   * @param {string} key
   * @param {boolean} isolate
   */
  function toggle(key, isolate) {
    const next = nextHidden(keys, hidden, key, isolate);
    const before = hiddenKeys;
    hidden = next;
    for (const name of keys) {
      if (before.has(name) !== next.includes(name))
        dispatch("legend:toggle", { series: name, hidden: !before.has(name) });
    }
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
  groups={isLegendShown
    ? keys.map((key) => ({
        key,
        label: nameOf(key),
        color: groupColors.get(key) ?? "",
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    rows: blocks.map((block, i) => ({
      key: block.id,
      name: block.name,
      cells: [String(nodes[i].depth + 1), block.value, block.share],
    })),
  })}
  read={() => ({
    columns,
    rows: nodes.map((node) => [
      node.label,
      node.depth + 1,
      node.value,
      node.share,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : detail(index))}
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
