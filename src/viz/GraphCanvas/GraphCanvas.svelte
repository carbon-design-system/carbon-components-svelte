<script>
  /**
   * @template [N=any]
   * @template [L=any]
   */

  /**
   * @typedef {{ id: string; label: string; group: string; lane: string | undefined; row: any; hidden: number; links: Array<{ source: string; target: string; rows: any[] }> }} CanvasNode
   */

  /**
   * @event {CanvasNode | null} hover Fires when the pointer or a key moves to another node, and with `null` when it leaves.
   * @event {CanvasNode & { originalEvent: Event }} select Fires when a node is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ id: string; collapsed: boolean }} toggle Fires when what only a node leads to is folded away or shown.
   * @event {{ k: number; tx: number; ty: number }} transform Fires when the view moves or zooms.
   */

  /**
   * @slot {{ node: CanvasNode; selected: boolean }} node - What a node shows, in place of its name. It takes no pointer, so it can't have controls.
   * @slot {{}} actions - Controls at the end of the title row, before those of the view.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `nodes`.
   */

  /** @restProps {figure} */

  /**
   * Specify the nodes.
   * @type {ReadonlyArray<N>}
   */
  export let nodes = [];

  /**
   * Specify the links between them. Rows with the same ends are one link.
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
   * Specify how to read the group of a node, which gives it a color.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /**
   * Specify how to read the lane of a node, such as the team that has it.
   * Each lane is a band of its own.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number | null | undefined) | undefined}
   */
  export let lane = undefined;

  /**
   * Specify the order of the lanes. By default they are in that of the nodes.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let lanes = undefined;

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

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as what a link means */
  export let subtitle = "";

  /** Set to `true` to go from top to bottom, and not to the right */
  export let vertical = false;

  /** Specify the height in pixels. What doesn't fit is out of view. */
  export let height = 400;

  /** Specify the width of a node, in pixels */
  export let nodeWidth = 160;

  /** Specify the height of a node, in pixels */
  export let nodeHeight = 48;

  /**
   * Specify the ids of the folded nodes. What only they lead to is hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let collapsed = [];

  /** Set to `true` to make nodes selectable */
  export let selectable = false;

  /**
   * Specify the id of the selected node.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Specify the view: a scale, and where the origin of the graph is on the
   * stage in pixels. `null` shows all of it, or its start where all of it
   * would be too small to read.
   * @type {{ k: number; tx: number; ty: number } | null}
   */
  export let transform = null;

  /**
   * Set to `false` to hide the buttons that zoom, or pass your own labels
   * for them.
   * @type {boolean | { zoomIn?: string; zoomOut?: string; fit?: string }}
   */
  export let controls = true;

  /**
   * Set to `false` to hide the map in the corner, which shows when a part of
   * the graph is out of view.
   */
  export let minimap = true;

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

  /** Set to `false` to hide the legend, which names the groups */
  export let legend = true;

  /**
   * Set to `true` to show a toolbar with a data table view and a download,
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
   * @type {{ source?: string; target?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("./canvas-words.js").CanvasWords>}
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

  import { createEventDispatcher, tick } from "svelte";
  import Button from "../../Button/Button.svelte";
  import BuiltinFitToScreen from "../../icons/FitToScreen.svelte";
  import BuiltinZoomIn from "../../icons/ZoomIn.svelte";
  import BuiltinZoomOut from "../../icons/ZoomOut.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { describeNode, joinGraph } from "../utils/graph.js";
  import { colorGroups, listGroups } from "../utils/group-legend.js";
  import { layoutLayered } from "../utils/layout-layered.js";
  import { getPageColors } from "../utils/page-colors.js";
  import {
    centerOn,
    keepIn,
    keepPart,
    READABLE,
    reveal,
    scrollBy,
    showAll,
    showStart,
    stagePointer,
    zoomBy,
  } from "../utils/stage-view.js";
  import StageMap from "./StageMap.svelte";
  import { CANVAS_WORDS } from "./canvas-words.js";
  import { graphKey, headOf, lineOf, nodeAt } from "./graph-geometry.js";

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  const localeContext = getLocaleContext();
  const {
    FitToScreen = BuiltinFitToScreen,
    ZoomIn = BuiltinZoomIn,
    ZoomOut = BuiltinZoomOut,
  } = getIconContext();
  /** Around the graph. */
  const PAD = 16;
  /** Around the nodes of a lane. */
  const IN_LANE = 8;
  /** The line of a lane's name above it. */
  const LANE_NAME = 20;
  /** Around a node that a key brings into view. */
  const AROUND = 24;
  /** What stays on the stage of a graph that got smaller. */
  const PART = 48;
  const ZOOM = 1.25;
  /** The least width of a stage that has a map. */
  const LEAST_MAP = 480;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** @type {string | null} */
  let activeId = null;
  let isWhole = false;
  /** @type {HTMLDivElement | null} */
  let stage = null;
  /** @type {import("../Chart/context.js").ChartTip | null} */
  let tip = null;

  $: read = {
    id: toAccessor(id),
    label: label === undefined ? undefined : toAccessor(label),
    group: group === undefined ? undefined : toAccessor(group),
    source: toAccessor(source),
    target: toAccessor(target),
    directed: true,
  };
  $: laneOf = lane === undefined ? undefined : toAccessor(lane);
  $: graph = joinGraph(nodes, links, read);
  $: byId = new Map(graph.nodes.map((node) => [node.id, node]));
  $: laneById = new Map(
    laneOf
      ? nodes.flatMap((row, i) => {
          const own = laneOf(row, i);
          return own === null || own === undefined
            ? []
            : [/** @type {const} */ ([String(read.id(row, i)), String(own)])];
        })
      : [],
  );
  $: folded = collapsed.map(String);
  // Depends on the data and what is folded only, so a move of the view never
  // lays it out again.
  $: layout = layoutLayered(
    graph.nodes.map((node) => ({ id: node.id, lane: laneById.get(node.id) })),
    graph.links.map((link) => ({
      source: link.source.id,
      target: link.target.id,
    })),
    {
      isVertical: vertical,
      nodeWidth,
      nodeHeight,
      collapsed: folded,
      lanes: laneOf ? lanes?.map(String) : [],
    },
  );
  $: keys = read.group ? listGroups(nodes, read.group) : [];
  $: groupColors = colorGroups(keys, palette, { ...$pageColors, ...colors });

  $: size = {
    width: Math.max(1, (measured || 640) - 2),
    height: Math.max(1, (room || height) - 2),
  };
  $: laneNames =
    vertical || layout.lanes.length === 0
      ? 0
      : Math.max(...layout.lanes.map(({ key }) => labelWidth(key))) + PAD;
  $: box = {
    x: -PAD - laneNames,
    y: -PAD - (vertical && layout.lanes.length > 0 ? LANE_NAME : 0),
    width: layout.width + 2 * PAD + laneNames,
    height:
      layout.height +
      2 * PAD +
      (vertical && layout.lanes.length > 0 ? LANE_NAME : 0),
  };
  $: whole = showAll(box, size);
  $: shown = transform
    ? keepPart(transform, box, size, PART)
    : whole.k >= READABLE || isWhole
      ? whole
      : showStart(
          layout.nodes.filter(({ rank }) => rank === 0),
          box,
          size,
          { isVertical: vertical, around: PAD },
        );
  $: isDrawn = !loading && !error && layout.nodes.length > 0;
  $: isCut =
    box.width * shown.k > size.width + 1 ||
    box.height * shown.k > size.height + 1;

  $: hasMap = minimap && isCut && size.width >= LEAST_MAP;
  $: active = layout.nodes.findIndex((node) => node.id === activeId);
  // Drawn again over the others, which would cross them.
  $: activeLinks = layout.links.filter(
    ({ source: from, target: to }) => from === activeId || to === activeId,
  );
  $: words = { ...CANVAS_WORDS, ...(typeof summary === "object" && summary) };
  $: stops = layout.nodes.map((node) => {
    const own = byId.get(node.id);
    if (!own) return "";
    const kinds = new Set([own.group, laneById.get(node.id) ?? ""]);
    const group = [...kinds].filter(Boolean).join(", ");
    return [
      describeNode(
        { ...own, group },
        {
          directed: true,
          isSelected: selectable && node.id === selected,
          write: () => "",
          words,
          locale: $localeContext.locale,
        },
      ),
      ...(node.isFolded
        ? [words.folded(node.hidden, $localeContext.locale)]
        : node.under > 0
          ? [words.open]
          : []),
    ].join(". ");
  });
  $: summed = words.size(
    graph.nodes.length,
    graph.links.length,
    $localeContext.locale,
  );
  $: labels = {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to view",
    ...(typeof controls === "object" && controls),
  };
  $: columns = [headerLabels.source ?? "From", headerLabels.target ?? "To"];
  $: items = new Map(
    layout.nodes.map((node) => [node.id, detailOf(node, byId, laneById)]),
  );

  /**
   * @param {import("../utils/layout-layered.js").LayeredNode} node
   * @param {typeof byId} all
   * @param {typeof laneById} laneFor
   * @returns {CanvasNode}
   */
  function detailOf({ id: key, hidden }, all, laneFor) {
    const own = all.get(key);
    return {
      id: key,
      label: own?.label ?? key,
      group: own?.group ?? "",
      lane: laneFor.get(key),
      row: own?.row,
      hidden,
      links: (own?.links ?? []).map((link) => ({
        source: link.source.id,
        target: link.target.id,
        rows: link.rows,
      })),
    };
  }

  /** @param {number} index */
  function setActive(index) {
    const next = layout.nodes[index]?.id ?? null;
    if (next === activeId) return;
    activeId = next;
    placeTip(index);
    dispatch("hover", next === null ? null : items.get(next));
  }

  /**
   * A name that is whole needs no box to say it again.
   * @param {number} index
   */
  async function placeTip(index) {
    tip = null;
    await tick();
    const node = layout.nodes[index];
    if (!node || node.id !== activeId) return;
    const name = stage?.querySelector(
      ".bx--viz-canvas__node--active > .bx--viz-canvas__name",
    );
    if (!name || name.scrollHeight <= name.clientHeight + 1) return;
    tip = {
      x: ((node.x + node.width / 2) * shown.k + shown.tx) / size.width,
      y: [
        node.y * shown.k + shown.ty,
        (node.y + node.height) * shown.k + shown.ty,
      ],
      title: items.get(node.id)?.label ?? "",
      rows: [],
    };
  }

  /** @param {number} index */
  function goTo(index) {
    const node = layout.nodes[index];
    if (node) {
      const { tx, ty } = reveal(shown, node, size, AROUND);
      pan(tx - shown.tx, ty - shown.ty);
    }
    setActive(index);
  }

  /** @param {number} index */
  async function fold(index) {
    const node = layout.nodes[index];
    if (!node || (!node.isFolded && node.under === 0)) return;
    const { k, tx, ty } = shown;
    collapsed = node.isFolded
      ? collapsed.filter((each) => String(each) !== node.id)
      : [...collapsed, node.id];
    dispatch("toggle", { id: node.id, collapsed: !node.isFolded });
    await tick();
    // It stays under the pointer, wherever the others go.
    const next = layout.nodes.find(({ id: each }) => each === node.id);
    if (next)
      move({
        k,
        tx: tx + (node.x - next.x) * k,
        ty: ty + (node.y - next.y) * k,
      });
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const node = layout.nodes[index];
    if (!selectable || !node) return;
    selected = selected === node.id ? null : node.id;
    dispatch("select", {
      .../** @type {CanvasNode} */ (items.get(node.id)),
      originalEvent,
    });
  }

  /**
   * @param {import("../utils/stage-view.js").StageView} next
   * @returns {boolean} Whether it has moved.
   */
  function move(next) {
    const kept = keepPart(next, box, size, PART);
    if (
      kept.k === shown.k &&
      Math.abs(kept.tx - shown.tx) < 0.5 &&
      Math.abs(kept.ty - shown.ty) < 0.5
    )
      return false;
    transform = kept;
    tip = null;
    dispatch("transform", kept);
    return true;
  }

  /**
   * @param {number} right
   * @param {number} down
   */
  function pan(right, down) {
    return move(scrollBy(shown, { x: right, y: down }, box, size));
  }

  /** @param {number} factor */
  function zoom(factor, at = { x: size.width / 2, y: size.height / 2 }) {
    move(keepIn(zoomBy(shown, factor, at), box, size));
  }

  function fit() {
    isWhole = true;
    transform = null;
    tip = null;
    dispatch("transform", whole);
  }

  /** @param {MouseEvent} event */
  function isOffMap({ target: pressed }) {
    return !(
      pressed instanceof Element && pressed.closest(".bx--viz-canvas__map")
    );
  }

  /** @param {MouseEvent} event */
  function findNode(event) {
    if (!stage) return { index: -1, isCount: false };
    const { left, top } = stage.getBoundingClientRect();
    return nodeAt(
      layout.nodes,
      (event.clientX - left - stage.clientLeft - shown.tx) / shown.k,
      (event.clientY - top - stage.clientTop - shown.ty) / shown.k,
    );
  }

  /** @param {MouseEvent} event */
  function onClick(event) {
    const { index, isCount } = findNode(event);
    if (isCount) fold(index);
    else select(index, event);
  }

  /** @param {KeyboardEvent} event */
  function onKey({ key, ctrlKey, metaKey }) {
    // Those are the zoom of the page.
    if (ctrlKey || metaKey) return false;
    if (key === "+" || key === "=") zoom(ZOOM);
    else if (key === "-") zoom(1 / ZOOM);
    else if (key === "0") fit();
    else {
      const action = graphKey(key, layout, active);
      if (action === "fold") fold(active);
      else if (action) goTo(action.to);
      return action !== null;
    }
    return true;
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {subtitle}
  {toolbar}
  drawn={false}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={layout.nodes.length === 0}
  height={room || height}
  {stops}
  {active}
  size={summed}
  summary={summary ? summed : ""}
  {tip}
  {onKey}
  legend={legend && keys.length > 1
    ? keys.map((key) => ({ label: key, color: groupColors.get(key) ?? "" }))
    : []}
  table={() => ({
    columns,
    textColumns: 2,
    rows: graph.links.map(({ source: from, target: to }) => ({
      key: JSON.stringify([from.id, to.id]),
      name: from.label,
      cells: [to.label],
    })),
  })}
  read={() => ({
    columns,
    rows: graph.links.map(({ source: from, target: to }) => [
      from.label,
      to.label,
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
  <!-- The slider is the graph for a keyboard and a screen reader. -->
  <div
    bind:this={stage}
    class:bx--viz-canvas={true}
    class:bx--viz-canvas--cut={isCut}
    class:bx--viz-canvas--pressable={selectable && active >= 0}
    aria-hidden="true"
    dir="ltr"
    use:stagePointer={{
      onMove: pan,
      onZoom: zoom,
      accept: isOffMap,
    }}
    on:mousemove={(event) =>
      setActive(isOffMap(event) ? findNode(event).index : -1)}
    on:mouseleave={() => setActive(-1)}
    on:click={onClick}
    on:dblclick={(event) => fold(findNode(event).index)}
  >
    <div
      class:bx--viz-canvas__world={true}
      style:transform="translate({shown.tx}px, {shown.ty}px) scale({shown.k})"
    >
      {#each layout.lanes as band (band.key)}
        <div
          class:bx--viz-canvas__lane={true}
          style:left="{band.x - IN_LANE}px"
          style:top="{band.y - IN_LANE}px"
          style:width="{band.width + 2 * IN_LANE}px"
          style:height="{band.height + 2 * IN_LANE}px"
        >
          <span
            class:bx--viz-canvas__lane-name={true}
            class:bx--viz-canvas__lane-name--above={vertical}>{band.key}</span
          >
        </div>
      {/each}
      <svg
        class:bx--viz-canvas__links={true}
        width={layout.width}
        height={layout.height}
      >
        {#each [layout.links, activeLinks] as own, i (i === 0 ? "all" : "active")}
          <g class:bx--viz-canvas__links--active={i === 1}>
            {#each own as link (JSON.stringify([link.source, link.target]))}
              <g class:bx--viz-canvas__link--back={link.isBack}>
                <path
                  class:bx--viz-canvas__line={true}
                  d={lineOf(link.points)}
                />
                <path
                  class:bx--viz-canvas__head={true}
                  d={headOf(link.points)}
                />
              </g>
            {/each}
          </g>
        {/each}
      </svg>
      {#each layout.nodes as node (node.id)}
        {@const item = items.get(node.id)}
        {@const color = groupColors.get(item?.group ?? "")}
        <div
          class:bx--viz-canvas__node={true}
          class:bx--viz-canvas__node--grouped={color !== undefined}
          class:bx--viz-canvas__node--active={node.id === activeId}
          class:bx--viz-canvas__node--selected={selectable &&
            node.id === selected}
          style:--bx-viz-color={color}
          style:left="{node.x}px"
          style:top="{node.y}px"
          style:width="{node.width}px"
          style:height="{node.height}px"
        >
          <slot
            name="node"
            node={item}
            selected={selectable && node.id === selected}
          >
            <span class:bx--viz-canvas__name={true}>{item?.label}</span>
          </slot>
          {#if node.isFolded && node.hidden > 0}
            <span class:bx--viz-canvas__count={true}>+{node.hidden}</span>
          {/if}
        </div>
      {/each}
    </div>
    {#if hasMap}
      <StageMap
        nodes={layout.nodes}
        {box}
        {shown}
        {size}
        active={layout.nodes[active]}
        on:go={({ detail: point }) =>
          move(keepIn(centerOn(shown.k, point, size), box, size))}
      />
    {/if}
  </div>
  <svelte:fragment slot="actions">
    <slot name="actions" />
    {#if controls && view === "chart" && isDrawn}
      <div class:bx--viz-canvas__controls={true}>
        {#each [{ label: labels.zoomIn, icon: ZoomIn, press: () => zoom(ZOOM) }, { label: labels.zoomOut, icon: ZoomOut, press: () => zoom(1 / ZOOM) }, { label: labels.fit, icon: FitToScreen, press: fit }] as { label: iconDescription, icon, press } (icon)}
          <Button
            kind="ghost"
            size="small"
            {icon}
            {iconDescription}
            tooltipPosition="bottom"
            tooltipAlignment="end"
            on:click={press}
          />
        {/each}
      </div>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
