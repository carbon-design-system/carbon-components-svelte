<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("../utils/fold-tree.js").TreeItem<T> | null} hover Fires when the pointer or a key moves to another name, and with `null` when it leaves.
   * @event {import("../utils/fold-tree.js").TreeItem<T> & { originalEvent: Event }} select Fires when a name is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ id: string; collapsed: boolean }} toggle Fires when what is below a name is folded away or shown.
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
   * Specify how to read the name of a node. Defaults to its id.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as what the levels are */
  export let subtitle = "";

  /**
   * Specify where the names stand: each in the column of its level, or all
   * that have nothing below them in the last column.
   * @type {"tree" | "dendrogram"}
   */
  export let type = "tree";

  /**
   * Specify the height in pixels, which the names share. By default each has
   * 28 pixels.
   * @type {number | undefined}
   */
  export let height = undefined;

  /**
   * Specify the ids of the nodes whose children are folded away.
   * @type {ReadonlyArray<string | number>}
   */
  export let collapsed = [];

  /**
   * Set to `true` to make names selectable. A click on a name then selects
   * it, and a click on its dot folds what is below it.
   */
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
   * @type {{ label?: string; parent?: string; level?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-tree.js").TreeWords>}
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
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartNodes from "../Chart/ChartNodes.svelte";
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { describeTree, TREE_WORDS } from "../utils/describe-tree.js";
  import { foldTree } from "../utils/fold-tree.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { DOT, layoutTree, LINE, TO_COUNT } from "./tree-geometry.js";

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  /** Around a name that is lit. */
  const AROUND = 4;
  /** A name can be pressed on this much. */
  const TARGET = 24;
  /** Lines to leave room for while there is no data. */
  const PLACEHOLDER = 8;

  let measured = 0;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: labelOf = toAccessor(label ?? id);
  $: nameOf = (
    /** @type {import("../utils/fold-tree.js").FoldNode<T>} */ node,
  ) => String(labelOf(node.row, node.index));
  $: read = { id: toAccessor(id), parent: toAccessor(parent) };
  $: all = foldTree(data, { ...read, collapsed: [] });
  $: nodes =
    collapsed.length > 0 ? foldTree(data, { ...read, collapsed }) : all;
  // Depends on the data, the size and what is folded, so hover never lays the
  // names out again.
  $: tree = layoutTree(nodes, {
    nameOf,
    widthOf,
    room: measured || 640,
    height: height ?? 0,
    isAligned: type === "dendrogram",
  });
  $: words = { ...TREE_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeTree(all, nameOf, words, $localeContext.locale);
  $: items = nodes.map((node, i) => {
    const name = nameOf(node);
    return {
      id: node.id,
      parentId: node.parent && node.parent.id,
      count: node.count,
      isFolded: node.isFolded,
      stop: [name, words.level(node.depth + 1)],
      whole:
        tree.spots[i].name === name ? undefined : { title: name, rows: [] },
    };
  });
  $: headers = {
    label: "Name",
    parent: "Part of",
    level: "Level",
    ...headerLabels,
  };
  $: columns = [headers.label, headers.parent, headers.level];

  /** @param {number} index */
  function itemOf(index) {
    const { id: key, parent: up, depth, count, row, index: at } = nodes[index];
    return {
      id: key,
      label: nameOf(nodes[index]),
      parent: up && up.id,
      depth,
      count,
      datum: row,
      index: at,
    };
  }
</script>

<ChartNodes
  bind:ref
  bind:view
  bind:collapsed
  bind:selected
  nodes={items}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={nodes.length === 0}
  width={tree.width}
  height={nodes.length > 0 ? tree.height : (height ?? PLACEHOLDER * LINE)}
  {selectable}
  {words}
  size={described.size}
  summary={summary ? described.summary : ""}
  table={() => ({
    columns,
    textColumns: 2,
    rows: all.map((node) => ({
      key: node.id,
      name: nameOf(node),
      cells: [node.parent ? nameOf(node.parent) : "", String(node.depth + 1)],
    })),
  })}
  read={() => ({
    columns,
    rows: all.map((node) => [
      nameOf(node),
      node.parent ? nameOf(node.parent) : null,
      node.depth + 1,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail }) => {
    measured = detail.width;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : itemOf(index))}
  on:select={({ detail: { index, originalEvent } }) =>
    dispatch("select", { ...itemOf(index), originalEvent })}
  on:fold={({ detail }) => dispatch("toggle", detail)}
  let:active
  let:setActive
  let:press
  let:fold
>
  <text
    class:bx--viz-tree__name={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  {#each tree.links as { id: key, d } (key)}
    <path class:bx--viz-tree__link={true} {d} />
  {/each}
  {#each items as { id: key, count, isFolded }, index (key)}
    {@const { name, width, x, y, dot } = tree.spots[index]}
    {@const end = isFolded
      ? dot + TO_COUNT + widthOf(String(count))
      : count > 0
        ? dot + DOT
        : x + width}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      class:bx--viz-tree__node={true}
      class:bx--viz-tree__node--active={index === active}
      class:bx--viz-tree__node--selected={selectable && key === selected}
      class:bx--viz-tree__node--pressable={selectable || count > 0}
      data-active={index === active ? "" : undefined}
      on:mouseenter={() => setActive(index)}
      on:mouseleave={() => setActive(-1)}
      on:click={(event) => press(index, event)}
    >
      <rect
        class:bx--viz-tree__area={true}
        x={x - AROUND}
        y={y - TARGET / 2}
        width={end - x + 2 * AROUND}
        height={TARGET}
      />
      <text class:bx--viz-tree__name={true} {x} {y} dy="0.32em">{name}</text>
      {#if count > 0}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <g
          class:bx--viz-tree__fold={true}
          on:click|stopPropagation={() => fold(index)}
        >
          <rect
            class:bx--viz-tree__target={true}
            x={dot - TARGET / 2}
            y={y - TARGET / 2}
            width={Math.max(TARGET, end - dot + TARGET / 2 + AROUND)}
            height={TARGET}
          />
          <circle
            class:bx--viz-tree__dot={true}
            class:bx--viz-tree__dot--folded={isFolded}
            cx={dot}
            cy={y}
            r={DOT}
          />
          {#if isFolded}
            <text
              class:bx--viz-tree__count={true}
              x={dot + TO_COUNT}
              {y}
              dy="0.32em">{count}</text
            >
          {/if}
        </g>
      {/if}
    </g>
  {/each}
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartNodes>
