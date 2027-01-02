<script>
  /**
   * @template [T=any]
   */

  /**
   * @typedef {{ kind: "name"; name: string; value: number; incoming: number; outgoing: number }} AlluvialName
   * @typedef {{ kind: "link"; source: string; target: string; value: number; rows: any[] }} AlluvialLink
   */

  /**
   * @event {AlluvialName | AlluvialLink | null} hover Fires when the pointer or a key moves to another name or link, and with `null` when it leaves.
   * @event {AlluvialName & { links: AlluvialLink[]; originalEvent: Event }} select Fires when a name is activated by click, Enter or Space. Requires `selectable`.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one for each flow between two names. Rows of the same
   * two names are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the name a link starts at: a property name or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let source;

  /**
   * Specify how to read the name a link leads to: a property name or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let target;

  /**
   * Specify how to read the amount from a row: a property name or a function.
   * The width of a flow goes with it.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the height in pixels. The width follows the container. A column
   * with many names makes the chart higher.
   */
  export let height = 360;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the names in the first column: `"distinct"`, or one
   * of Carbon's categorical palettes. The other names are gray.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per name, in any column. A flow has the color of the
   * name it starts at.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the names that matter. They and their flows have a color, and the
   * rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Set to `true` to make names selectable */
  export let selectable = false;

  /**
   * Specify the selected name.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Specify the text below the chart when some flows lead back, which it can't
   * draw. The data table has them.
   * @type {(count: number) => string}
   */
  export let leftOutLabel = (count) =>
    `${count} ${count === 1 ? "flow" : "flows"} back not shown`;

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
   * Override the headers of the table and of the CSV file, and the words
   * for what comes in and what goes out in a tooltip.
   * @type {{ source?: string; target?: string; value?: string; incoming?: string; outgoing?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-links.js").LinkWords>}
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
  import { fitLabel, labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { breakName } from "../utils/break-name.js";
  import {
    describeEnds,
    describeLinks,
    LINK_WORDS,
  } from "../utils/describe-links.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { colorGroups } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
  } from "../utils/page-colors.js";
  import { pointerTip } from "../utils/pointer-tip.js";
  import { linkNames, sumLinks } from "../utils/sum-links.js";
  import {
    BAR,
    GAP,
    layoutFlow,
    nameRoom,
    TO_NAME,
    TWO_LINES,
  } from "./alluvial-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** Between a name and its amount. */
  const SPACE = 4;
  /** Half of the distance between two lines of a name. */
  const HALF_LINE = 8;
  /** How far beside its bar a name takes the pointer. */
  const REACH = 8;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The place of a name in the order of the keys, or -1. */
  let active = -1;
  /** The place of the link under the pointer, or -1. */
  let pointed = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y"> | null} */
  let spot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: links = sumLinks(data, {
    source: toAccessor(source),
    target: toAccessor(target),
    value: toAccessor(value),
  });
  $: width = measured || 640;
  // Depends on the data and the size only, so hover never lays it out again.
  $: flow = layoutFlow(links, { width, height: room || height });
  $: pinned = { ...$pageColors, ...colors };
  // A color for every name would be more than can be told apart.
  $: starts = new Set(
    flow.nodes.filter(({ column }) => column === 0).map(({ name }) => name),
  );
  // In the order of the data, since that of the layout goes with the amounts.
  $: startColors = colorGroups(
    linkNames(links).filter((name) => starts.has(name)),
    palette,
    pinned,
  );
  $: grays = contextColors(linkNames(links), highlight, pinned);
  $: colorOf = (/** @type {string} */ name) =>
    grays[name] ??
    startColors.get(name) ??
    /** @type {string} */ (pinnedColor(pinned, name, CONTEXT_COLOR));
  // A flow into a name that matters has its color, unless it comes from one.
  $: flowColor = (
    /** @type {import("./alluvial-geometry.js").FlowLink} */ { source, target },
  ) =>
    grays[source.name] === CONTEXT_COLOR
      ? grays[target.name]
      : colorOf(source.name);
  $: write = resolveFormat(format, effectiveLocale);
  $: names = nameRoom(flow, width, {
    name: widthOf,
    value: (amount) => SPACE + widthOf(write(amount)),
  });
  $: linesOf = (
    /** @type {import("./alluvial-geometry.js").FlowNode} */ node,
  ) =>
    node.height < TWO_LINES
      ? [fitLabel(node.name, names.room(node), widthOf)]
      : breakName(node.name, names.room(node), widthOf);
  $: missing = links.length - flow.links.length;
  $: leftOut = missing > 0 ? leftOutLabel(missing) : "";
  // A name or a link can go while the pointer is on it.
  $: if (active >= flow.nodes.length) active = -1;
  $: if (pointed >= flow.links.length) pointed = -1;
  $: words = { ...LINK_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeLinks(
    flow.nodes.length,
    links,
    write,
    words,
    effectiveLocale,
  );
  $: stops = flow.nodes.map(({ name, value: amount }) =>
    describeEnds(
      { name, value: amount, isSelected: selectable && name === selected },
      links,
      write,
      words,
    ),
  );
  $: columns = [
    headerLabels.source ?? "From",
    headerLabels.target ?? "To",
    headerLabels.value ?? "Value",
  ];
  $: activeName = active < 0 ? null : flow.nodes[active].name;

  /** @param {import("./alluvial-geometry.js").FlowNode} node */
  function nameDetail({ name, value: amount, incoming, outgoing }) {
    const sum = (/** @type {typeof incoming} */ list) =>
      list.reduce((all, link) => all + link.value, 0);
    return {
      kind: "name",
      name,
      value: amount,
      incoming: sum(incoming),
      outgoing: sum(outgoing),
    };
  }

  /** @param {import("./alluvial-geometry.js").FlowLink} link */
  function linkDetail({ index }) {
    return { kind: "link", ...links[index] };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active && pointed < 0) return;
    active = index;
    pointed = -1;
    dispatch("hover", index < 0 ? null : nameDetail(flow.nodes[index]));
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
    dispatch("hover", linkDetail(flow.links[index]));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const node = flow.nodes[index];
    selected = selected === node.name ? null : node.name;
    dispatch("select", {
      ...nameDetail(node),
      links: [...node.incoming, ...node.outgoing].map(linkDetail),
      originalEvent,
    });
  }

  /** @type {(index: number, at: typeof pointed) => import("../Chart/context.js").ChartTip | null} */
  $: tipOf = (index, at) => {
    if (at >= 0 && spot) {
      const link = flow.links[at];
      const { source: from, target: to, value: amount } = link;
      return {
        ...spot,
        title: "",
        rows: [
          {
            label: `${from.name} → ${to.name}`,
            value: write(amount),
            color: flowColor(link),
          },
        ],
      };
    }
    if (index < 0) return null;
    const node = flow.nodes[index];
    const { name, incoming, outgoing } = nameDetail(node);
    const place = {
      x: (node.x + BAR / 2) / width,
      y: /** @type {[number, number]} */ ([node.y, node.y + node.height]),
    };
    if (incoming > 0 && outgoing > 0 && write(incoming) !== write(outgoing))
      return {
        ...place,
        title: name,
        rows: [
          { label: headerLabels.incoming ?? "In", value: write(incoming) },
          { label: headerLabels.outgoing ?? "Out", value: write(outgoing) },
        ],
      };
    return {
      ...place,
      title: "",
      rows: [{ label: name, value: write(node.value), color: colorOf(name) }],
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
  empty={flow.nodes.length === 0}
  {width}
  height={flow.height}
  {stops}
  {active}
  size={described.size}
  summary={summary
    ? [described.summary, ...(leftOut ? [`${leftOut}.`] : [])].join(" ")
    : ""}
  tip={tipOf(active, pointed)}
  table={() => ({
    columns,
    textColumns: 2,
    rows: links.map(({ source: from, target: to, value: amount }) => ({
      key: JSON.stringify([from, to]),
      name: from,
      cells: [to, write(amount)],
    })),
  })}
  read={() => ({
    columns,
    rows: links.map((link) => [link.source, link.target, link.value]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:step={({ detail: { index } }) => setActive(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <text
    class:bx--viz-flow__name={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-flow--active={active >= 0 || pointed >= 0}
    on:mouseleave={() => setActive(-1)}
  >
    {#each flow.links as link, i (link.index)}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <path
        class:bx--viz-flow__link={true}
        class:bx--viz-flow__link--active={i === pointed ||
          link.source.name === activeName ||
          link.target.name === activeName}
        style:--bx-viz-color={flowColor(link)}
        d={link.path}
        on:mousemove={(event) => point(i, event)}
        on:mouseleave={() => setActive(-1)}
      />
    {/each}
    {#each flow.nodes as node, i (node.name)}
      {@const lines = linesOf(node)}
      {@const isLast = node.column === flow.columns - 1}
      {@const isSelected = selectable && node.name === selected}
      {@const box = {
        x: node.x,
        y: node.y,
        width: BAR,
        height: Math.max(1, node.height),
      }}
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g
        class:bx--viz-flow--selectable={selectable}
        on:mouseenter={() => setActive(i)}
        on:mouseleave={() => setActive(-1)}
        on:click={(event) => select(i, event)}
      >
        <rect
          class:bx--viz-flow__area={true}
          x={node.x - REACH}
          y={node.y - GAP / 2}
          width={BAR + 2 * REACH}
          height={node.height + GAP}
        />
        {#if isSelected}
          <rect class:bx--viz-flow__selection={true} {...box} />
        {/if}
        <rect
          class:bx--viz-flow__bar={true}
          class:bx--viz-flow__bar--selected={isSelected}
          style:--bx-viz-color={colorOf(node.name)}
          {...box}
        />
        {#each lines as text, line (`${line} ${text}`)}
          <text
            class:bx--viz-flow__name={true}
            x={isLast ? node.x - TO_NAME : node.x + BAR + TO_NAME}
            y={node.y +
              node.height / 2 +
              (2 * line - lines.length + 1) * HALF_LINE}
            dy="0.32em"
            text-anchor={isLast ? "end" : "start"}
            >{text}{#if names.hasValues}<tspan
                class:bx--viz-flow__value={true}
                dx={SPACE}>{write(node.value)}</tspan
              >{/if}</text
          >
        {/each}
      </g>
    {/each}
  </g>
  <svelte:fragment slot="below">
    {#if leftOut}
      <p class:bx--viz-chart__note={true} aria-hidden="true">
        <bdi>{leftOut}</bdi>
      </p>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
