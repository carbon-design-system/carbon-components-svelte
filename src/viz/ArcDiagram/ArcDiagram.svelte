<script>
  /**
   * @template [N=any]
   * @template [L=any]
   */

  /**
   * @typedef {{ kind: "link"; source: string; target: string; value: number; rows: any[] }} LinkedPair
   * @typedef {{ kind: "node"; id: string; label: string; group: string; row: any; links: LinkedPair[] }} LinkedNode
   */

  /**
   * @event {LinkedNode | LinkedPair | null} hover Fires when the pointer or a key moves to another node or link, and with `null` when it leaves.
   * @event {LinkedNode & { originalEvent: Event }} select Fires when a node is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string; hidden: boolean }} legend:toggle Fires for each group the legend shows or hides.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the nodes.
   * @type {ReadonlyArray<N>}
   */
  export let nodes = [];

  /**
   * Specify the links between them. Rows with the same ends are summed.
   * @type {ReadonlyArray<L>}
   */
  export let links = [];

  /**
   * Specify how to read the id of a node: a property name or a function.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the name of a node, which defaults to its id.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read the group of a node. Its nodes and the links
   * from them have one color.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /**
   * Specify how to read the id of the node a link starts at.
   * @type {(keyof L & string) | ((row: L, index: number) => string | number)}
   */
  export let source;

  /**
   * Specify how to read the id of the node a link leads to.
   * @type {(keyof L & string) | ((row: L, index: number) => string | number)}
   */
  export let target;

  /**
   * Specify how to read the amount of a link, which its line is as thick as.
   * @type {(keyof L & string) | ((row: L, index: number) => number | null | undefined) | undefined}
   */
  export let value = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the order of the nodes: that of the data, by group, or those with
   * the most links first.
   * @type {"none" | "group" | "degree"}
   */
  export let sort = "none";

  /** Set to `true` to draw a link to an earlier node under the line */
  export let directed = false;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the groups: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per group.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `false` to hide the legend, which shows and hides the groups */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Groups";

  /**
   * Specify the hidden groups. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /** Set to `true` to make nodes selectable */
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
   * Override the headers of the table and of the CSV file, which has the
   * links.
   * @type {{ source?: string; target?: string; value?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/graph.js").GraphWords>}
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
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { describeLinks } from "../utils/describe-links.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import {
    describeNode,
    endRows,
    GRAPH_WORDS,
    joinGraph,
    linkWidths,
  } from "../utils/graph.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { getPageColors, SINGLE_COLOR } from "../utils/page-colors.js";
  import { plotSpot, pointerTip } from "../utils/pointer-tip.js";
  import { layoutArcs, NAMES, orderNodes, TO_NAME } from "./arc-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  const DOT = 5;
  /** Half of the distance between two lines of a name. */
  const HALF_LINE = 8;
  /** @type {[number, number]} */
  const WIDTHS = [1.5, 6];

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The place of a node, or -1. */
  let active = -1;
  /** The place of the link under the pointer, or -1. */
  let pointed = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y"> | null} */
  let spot = null;
  /** @type {SVGGElement | null} */
  let plot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: groupOf = group === undefined ? undefined : toAccessor(group);
  $: keys = groupOf ? listGroups(nodes, groupOf) : [];
  $: groupColors = colorGroups(keys, palette, { ...$pageColors, ...colors });
  $: hiddenKeys = new Set(hidden.map(String));
  $: graph = joinGraph(
    groupOf ? dropGroups(nodes, groupOf, hiddenKeys) : nodes,
    links,
    {
      id: toAccessor(id),
      label: label === undefined ? undefined : toAccessor(label),
      group: groupOf,
      source: toAccessor(source),
      target: toAccessor(target),
      value: value === undefined ? undefined : toAccessor(value),
      directed,
    },
  );
  $: ordered = orderNodes(graph.nodes, sort);
  $: places = new Map(ordered.map((node, i) => [node, i]));
  $: width = measured || 640;
  // Depends on the data and the size only, so hover never lays it out again.
  $: arcs = layoutArcs(
    graph.links.map((link) => ({
      source: places.get(link.source) ?? 0,
      target: places.get(link.target) ?? 0,
    })),
    {
      names: ordered.map((node) => node.label),
      widthOf,
      directed,
      width,
      height: room,
    },
  );
  $: strokes = linkWidths(graph.links, WIDTHS);
  $: colorOf = (/** @type {{ group: string }} */ node) =>
    groupColors.get(node.group) ?? SINGLE_COLOR;
  // A node or a link can go while the pointer is on it.
  $: if (active >= ordered.length) active = -1;
  $: if (pointed >= graph.links.length) pointed = -1;
  $: activeNode = active < 0 ? null : ordered[active];
  $: stops = ordered.map((node) =>
    describeNode(node, {
      directed,
      isSelected: selectable && node.id === selected,
      write,
      words,
      locale: effectiveLocale,
    }),
  );
  $: write = (/** @type {number} */ amount) =>
    value === undefined ? "" : resolveFormat(format, effectiveLocale)(amount);
  $: words = { ...GRAPH_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeLinks(
    graph.nodes.length,
    value === undefined
      ? []
      : graph.links.map((link) => ({
          source: link.source.label,
          target: link.target.label,
          value: link.value,
        })),
    write,
    words,
    effectiveLocale,
  );
  $: size = words.size(graph.nodes.length, graph.links.length, effectiveLocale);
  $: columns = [
    headerLabels.source ?? "From",
    headerLabels.target ?? "To",
    ...(value === undefined ? [] : [headerLabels.value ?? "Value"]),
  ];

  /** @param {import("../utils/graph.js").GraphLink} link */
  function linkDetail({ source: from, target: to, value: amount, rows }) {
    return {
      kind: "link",
      source: from.id,
      target: to.id,
      value: amount,
      rows,
    };
  }

  /** @param {import("../utils/graph.js").GraphNode} node */
  function nodeDetail(node) {
    return {
      kind: "node",
      id: node.id,
      label: node.label,
      group: node.group,
      row: node.row,
      links: node.links.map(linkDetail),
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active && pointed < 0) return;
    active = index;
    pointed = -1;
    dispatch("hover", index < 0 ? null : nodeDetail(ordered[index]));
    const svg = plot?.closest("svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const { x, y } = arcs.nodes[index];
    spot = plotSpot(svg, left + x, [
      top + y - 2 * DOT,
      top + y + (arcs.isUpright ? 2 * DOT : NAMES - DOT),
    ]);
  }

  /**
   * @param {number} index
   * @param {MouseEvent & { currentTarget: Element }} event
   */
  function point(index, event) {
    spot = pointerTip(event);
    if (index === pointed) return;
    active = -1;
    pointed = index;
    dispatch("hover", linkDetail(graph.links[index]));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const node = ordered[index];
    selected = selected === node.id ? null : node.id;
    dispatch("select", { ...nodeDetail(node), originalEvent });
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

  /** @type {(index: number, at: typeof pointed, place: typeof spot) => import("../Chart/context.js").ChartTip | null} */
  $: tipOf = (index, at, place) => {
    if (!place) return null;
    if (at >= 0) {
      const { source: from, target: to, value: amount } = graph.links[at];
      return {
        ...place,
        title: "",
        rows: [
          {
            label: `${from.label} ${directed ? "→" : "–"} ${to.label}`,
            value: write(amount),
            color: colorOf(from),
          },
        ],
      };
    }
    if (index < 0) return null;
    const node = ordered[index];
    return {
      ...place,
      title: node.label,
      rows: endRows(node, {
        directed,
        write,
        words,
        colorOf,
        locale: effectiveLocale,
      }),
    };
  };
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={ordered.length === 0}
  scrolls={arcs.isUpright}
  width={arcs.width}
  height={arcs.height}
  {stops}
  {active}
  {size}
  summary={summary ? (value === undefined ? size : described.summary) : ""}
  tip={tipOf(active, pointed, spot)}
  groups={legend && keys.length > 1
    ? keys.map((key) => ({
        key,
        label: key,
        color: groupColors.get(key) ?? "",
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    textColumns: 2,
    rows: graph.links.map(({ source: from, target: to, value: amount }) => ({
      key: JSON.stringify([from.id, to.id]),
      name: from.label,
      cells: [to.label, ...(value === undefined ? [] : [write(amount)])],
    })),
  })}
  read={() => ({
    columns,
    rows: graph.links.map(({ source: from, target: to, value: amount }) => [
      from.label,
      to.label,
      ...(value === undefined ? [] : [amount]),
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:step={({ detail: { index } }) => setActive(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <text
    class:bx--viz-graph__name={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    bind:this={plot}
    class:bx--viz-graph--active={active >= 0 || pointed >= 0}
    on:mouseleave={() => setActive(-1)}
  >
    <line
      class:bx--viz-graph__line={true}
      x1={arcs.isUpright ? arcs.line : arcs.ends[0]}
      x2={arcs.isUpright ? arcs.line : arcs.ends[1]}
      y1={arcs.isUpright ? arcs.ends[0] : arcs.line}
      y2={arcs.isUpright ? arcs.ends[1] : arcs.line}
    />
    {#each graph.links as link, i (link)}
      <path
        class:bx--viz-graph__link={true}
        class:bx--viz-graph__link--arc={true}
        class:bx--viz-graph__link--active={i === pointed ||
          link.source === activeNode ||
          link.target === activeNode}
        style:--bx-viz-color={colorOf(link.source)}
        stroke-width={strokes[i]}
        d={arcs.paths[i]}
      />
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <path
        class:bx--viz-graph__near={true}
        d={arcs.paths[i]}
        on:mousemove={(event) => point(i, event)}
        on:mouseleave={() => setActive(-1)}
      />
    {/each}
    {#each ordered as node, i (node.id)}
      {@const { x, y, lines } = arcs.nodes[i]}
      {@const half = Math.max(12, widthOf(node.label) / 2 + 4)}
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g
        class:bx--viz-graph--selectable={selectable}
        on:mouseenter={() => setActive(i)}
        on:mouseleave={() => setActive(-1)}
        on:click={(event) => select(i, event)}
      >
        <rect
          class:bx--viz-graph__area={true}
          x={arcs.isUpright ? x - 2 * DOT : x - half}
          y={arcs.isUpright ? y - arcs.row / 2 : y - 2 * DOT}
          width={arcs.isUpright
            ? 2 * DOT + TO_NAME + arcs.nameRoom + 4
            : 2 * half}
          height={arcs.isUpright ? arcs.row : NAMES + DOT}
        />
        {#if selectable && node.id === selected}
          <circle class:bx--viz-graph__ring={true} cx={x} cy={y} r={DOT + 3} />
        {/if}
        <circle
          class:bx--viz-graph__dot={true}
          style:--bx-viz-color={colorOf(node)}
          cx={x}
          cy={y}
          r={DOT}
        />
        {#each lines as text, line (`${line} ${text}`)}
          <text
            class:bx--viz-graph__name={true}
            x={arcs.isUpright ? x + TO_NAME : x}
            y={arcs.isUpright
              ? y + (2 * line - lines.length + 1) * HALF_LINE
              : y + 18}
            dy="0.32em"
            text-anchor={arcs.isUpright ? "start" : "middle"}>{text}</text
          >
        {/each}
      </g>
    {/each}
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
