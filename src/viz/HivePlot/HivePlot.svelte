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
   * @event {LinkedNode | null} hover Fires when the pointer or a key moves to another node, and with `null` when it leaves.
   * @event {LinkedNode & { originalEvent: Event }} select Fires when a node is activated by click, Enter or Space. Requires `selectable`.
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
   * Specify how to read the group of a node. Each has an axis.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number)}
   */
  export let group;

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

  /**
   * Specify how to read where a node stands on its axis, as a number. Without
   * one, those with more links stand further out.
   * @type {(keyof N & string) | ((row: N, index: number) => number | null | undefined) | undefined}
   */
  export let position = undefined;

  /**
   * Specify the groups in the order of their axes, clockwise from the top.
   * Defaults to the order first seen in the data.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let order = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the diameter in pixels, which is two times the length of an axis.
   * A narrower place makes it smaller, and not its text.
   */
  export let diameter = 280;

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
  import { colorGroups } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { plotSpot } from "../utils/pointer-tip.js";
  import { dotAt, layoutHive } from "./hive-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** Between a name and its count. */
  const SPACE = 4;
  /** Half of the distance between two lines of a name. */
  const HALF_LINE = 8;
  /** From the middle of a name to the tooltip above or below it. */
  const TO_TIP = 12;
  /** The names above and below, in a fullscreen chart. */
  const AROUND = 48;
  /** @type {[number, number]} */
  const WIDTHS = [1.5, 4];

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The place of a node in the order of the keys, or -1. */
  let active = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y" | "away"> | null} */
  let spot = null;
  /** @type {SVGGElement | null} */
  let plot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: graph = joinGraph(nodes, links, {
    id: toAccessor(id),
    label: label === undefined ? undefined : toAccessor(label),
    group: toAccessor(group),
    source: toAccessor(source),
    target: toAccessor(target),
    value: value === undefined ? undefined : toAccessor(value),
    directed: false,
  });
  $: groups = [
    ...new Set([...(order ?? []), ...graph.nodes.map((node) => node.group)]),
  ];
  $: groupColors = colorGroups(groups, palette, { ...$pageColors, ...colors });
  $: colorOf = (/** @type {{ group: string }} */ node) =>
    groupColors.get(node.group) ?? "";
  $: positionOf = position === undefined ? undefined : toAccessor(position);
  $: places = new Map(graph.nodes.map((node, i) => [node, i]));
  // Depends on the data and the size only, so hover never lays it out again.
  $: hive = layoutHive(
    groups,
    graph.nodes.map((node, i) => ({
      group: node.group,
      links: node.links,
      position: Number(positionOf?.(node.row, i) ?? Number.NaN),
    })),
    {
      width: measured || 640,
      diameter: room > 0 ? Math.max(diameter, room - AROUND) : diameter,
      links: graph.links.map((link) => ({
        source: places.get(link.source) ?? 0,
        target: places.get(link.target) ?? 0,
      })),
      widthOf: {
        name: widthOf,
        count: (amount) => SPACE + widthOf(String(amount)),
      },
    },
  );
  // The keys go along each axis, from the middle out.
  $: ordered = graph.nodes
    .map((node, i) => ({ node, ...hive.nodes[i] }))
    .sort(
      (a, b) =>
        groups.indexOf(a.node.group) - groups.indexOf(b.node.group) ||
        a.out - b.out,
    );
  $: strokes = linkWidths(graph.links, WIDTHS);
  // A node can go while the pointer is on it.
  $: if (active >= ordered.length) active = -1;
  $: activeNode = active < 0 ? null : ordered[active].node;
  $: chosen = selectable
    ? ordered.find(({ node }) => node.id === selected)
    : undefined;
  $: stops = ordered.map(({ node }) =>
    describeNode(node, {
      directed: false,
      isSelected: node === chosen?.node,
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
    if (index === active) return;
    active = index;
    dispatch("hover", index < 0 ? null : nodeDetail(ordered[index].node));
    const svg = plot?.closest("svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const { x, y } = ordered[index];
    const middle = top + hive.cy + y;
    const reach = hive.dot + 4;
    spot = plotSpot(svg, left + hive.cx + x, [middle - reach, middle + reach]);
  }

  // At the name of the axis, where it covers neither the dots nor the links.
  /** @param {number} index */
  function goTo(index) {
    setActive(index);
    const svg = plot?.closest("svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const { x, y, anchor } =
      hive.axes[groups.indexOf(ordered[index].node.group)].label;
    const middle = top + hive.cy + y;
    spot = {
      ...plotSpot(svg, left + hive.cx + x, [middle - TO_TIP, middle + TO_TIP]),
      away: [
        anchor === "start" ? 1 : anchor === "end" ? -1 : 0,
        y < 0 ? -1 : 1,
      ],
    };
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onMousemove(event) {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    setActive(
      dotAt(
        ordered,
        event.clientX - left - hive.cx,
        event.clientY - top - hive.cy,
      ),
    );
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const { node } = ordered[index];
    selected = selected === node.id ? null : node.id;
    dispatch("select", { ...nodeDetail(node), originalEvent });
  }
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
  scrolls
  width={hive.width}
  height={ordered.length > 0 ? hive.height : diameter}
  {stops}
  {active}
  {size}
  summary={summary ? (value === undefined ? size : described.summary) : ""}
  tip={activeNode && spot
    ? {
        ...spot,
        title: activeNode.label,
        rows: endRows(activeNode, {
          directed: false,
          write,
          words,
          colorOf,
          locale: effectiveLocale,
        }),
      }
    : null}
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
  on:step={({ detail: { index } }) => goTo(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <text
    class:bx--viz-graph__name={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    bind:this={plot}
    class:bx--viz-graph--active={active >= 0}
    class:bx--viz-graph--selectable={selectable && active >= 0}
    on:mousemove={onMousemove}
    on:mouseleave={() => setActive(-1)}
    on:click={(event) => select(active, event)}
  >
    <rect
      class:bx--viz-graph__area={true}
      width={hive.width}
      height={hive.height}
    />
    <g transform="translate({hive.cx} {hive.cy})">
      {#each hive.axes as axis (axis.group)}
        <line
          class:bx--viz-graph__axis={true}
          style:--bx-viz-color={groupColors.get(axis.group)}
          x1={axis.x1}
          x2={axis.x2}
          y1={axis.y1}
          y2={axis.y2}
        />
        {#each axis.label.lines as text, line (`${line} ${text}`)}
          <text
            class:bx--viz-graph__name={true}
            x={axis.label.x}
            y={axis.label.y +
              (2 * line - axis.label.lines.length + 1) * HALF_LINE}
            dy="0.32em"
            text-anchor={axis.label.anchor}
            >{text}{#if hive.hasCounts && line === axis.label.lines.length - 1}<tspan
                class:bx--viz-graph__count={true}
                dx={SPACE}>{axis.count}</tspan
              >{/if}</text
          >
        {/each}
      {/each}
      {#each graph.links as link, i (link)}
        <path
          class:bx--viz-graph__link={true}
          class:bx--viz-graph__link--active={link.source === activeNode ||
            link.target === activeNode}
          style:--bx-viz-color={colorOf(link.source)}
          stroke-width={strokes[i]}
          d={hive.paths[i]}
        />
      {/each}
      {#each ordered as { node, x, y } (node.id)}
        <circle
          class:bx--viz-graph__dot={true}
          style:--bx-viz-color={colorOf(node)}
          cx={x}
          cy={y}
          r={hive.dot}
        />
      {/each}
      {#if chosen}
        <circle
          class:bx--viz-graph__ring={true}
          cx={chosen.x}
          cy={chosen.y}
          r={hive.dot + 3}
        />
        <circle
          class:bx--viz-graph__dot={true}
          style:--bx-viz-color={colorOf(chosen.node)}
          cx={chosen.x}
          cy={chosen.y}
          r={hive.dot}
        />
      {/if}
    </g>
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
