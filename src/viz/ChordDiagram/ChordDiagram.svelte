<script>
  /**
   * @template [T=any]
   */

  /**
   * @typedef {{ kind: "name"; name: string; sent: number; received: number }} ChordName
   * @typedef {{ kind: "link"; source: string; target: string; forward: number; backward: number; rows: any[] }} ChordLink
   */

  /**
   * @event {ChordName | ChordLink | null} hover Fires when the pointer or a key moves to another name or link, and with `null` when it leaves.
   * @event {ChordName & { links: ChordLink[]; originalEvent: Event }} select Fires when a name is activated by click, Enter or Space. Requires `selectable`.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one for each direction between two names. Rows of the
   * same direction are summed.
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
   * A link is as wide as it at the end it starts from.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify the names in their order around the circle, clockwise from the
   * top. Defaults to the order first seen in the data.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let order = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the diameter of the circle in pixels. A narrower place makes it
   * smaller, and not its text.
   */
  export let diameter = 256;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the names: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per name. A link has the color of the name that
   * sends more.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `true` to make names selectable */
  export let selectable = false;

  /**
   * Specify the selected name.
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
   * Override the headers of the table and of the CSV file, which has what each
   * name sends to the others. The tooltip has the last two.
   * @type {{ name?: string; sent?: string; received?: string }}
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
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import {
    describeEnds,
    describeLinks,
    LINK_WORDS,
  } from "../utils/describe-links.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { colorGroups } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { plotSpot, pointerTip } from "../utils/pointer-tip.js";
  import { linkNames, sumLinks } from "../utils/sum-links.js";
  import {
    buildChord,
    groupArc,
    layoutCircle,
    ribbonPath,
  } from "./chord-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** Between a name and its amount. */
  const SPACE = 4;
  /** Half of the distance between two lines of a name. */
  const HALF_LINE = 8;
  /** Above and below the circle, in a fullscreen chart. */
  const AROUND = 40;
  /** From the middle of a name to the tooltip above or below it. */
  const TO_TIP = 12;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The place of a name, or -1. */
  let active = -1;
  /** The place of the link under the pointer, or -1. */
  let pointed = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y" | "away"> | null} */
  let spot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: links = sumLinks(data, {
    source: toAccessor(source),
    target: toAccessor(target),
    value: toAccessor(value),
  });
  $: names = [...new Set([...(order ?? []), ...linkNames(links)])];
  // Depends on the data only, so hover never builds it again.
  $: chord = buildChord(names, links);
  $: write = resolveFormat(format, effectiveLocale);
  $: circle = layoutCircle(chord, {
    width: measured || 640,
    diameter: room > 0 ? Math.max(diameter, room - AROUND) : diameter,
    widthOf: {
      name: widthOf,
      value: (amount) => SPACE + widthOf(write(amount)),
    },
  });
  $: nameColors = colorGroups(names, palette, { ...$pageColors, ...colors });
  $: colorOf = (/** @type {string} */ name) => nameColors.get(name) ?? "";
  // A name or a link can go while the pointer is on it.
  $: if (active >= names.length) active = -1;
  $: if (pointed >= chord.ribbons.length) pointed = -1;
  $: words = { ...LINK_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeLinks(
    names.length,
    links,
    write,
    words,
    effectiveLocale,
  );
  $: stops = chord.groups.map(({ name, sent }) =>
    describeEnds(
      { name, value: sent, isSelected: selectable && name === selected },
      links,
      write,
      words,
    ),
  );
  $: headers = {
    name: "From / to",
    sent: "Sends",
    received: "Receives",
    ...headerLabels,
  };
  $: columns = [headers.name, ...names, headers.sent];
  $: amountOf = (/** @type {string} */ from, /** @type {string} */ to) =>
    links.find((link) => link.source === from && link.target === to)?.value ??
    null;

  /** @param {number} index */
  function nameDetail(index) {
    const { name, sent, received } = chord.groups[index];
    return { kind: "name", name, sent, received };
  }

  /** @param {import("./chord-geometry.js").ChordRibbon} ribbon */
  function linkDetail({ source: from, target: to, forward, backward }) {
    const [start, end] = [names[from], names[to]];
    return {
      kind: "link",
      source: start,
      target: end,
      forward,
      backward,
      rows: links
        .filter(
          (link) =>
            (link.source === start && link.target === end) ||
            (link.source === end && link.target === start),
        )
        .flatMap(({ rows }) => rows),
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active && pointed < 0) return;
    active = index;
    pointed = -1;
    dispatch("hover", index < 0 ? null : nameDetail(index));
  }

  /** @param {number} index */
  function goTo(index) {
    setActive(index);
    const svg = ref?.querySelector(".bx--viz-chart__svg");
    if (!svg || index < 0) return;
    const { left, top } = svg.getBoundingClientRect();
    const { x, y, anchor } = circle.labels[index];
    const middle = top + circle.cy + y;
    spot = {
      ...plotSpot(svg, left + circle.cx + x, [
        middle - TO_TIP,
        middle + TO_TIP,
      ]),
      away: [anchor === "start" ? 1 : -1, y < 0 ? -1 : 1],
    };
  }

  /**
   * @param {number} index
   * @param {MouseEvent & { currentTarget: Element }} event
   */
  function pointName(index, event) {
    spot = pointerTip(event);
    setActive(index);
  }

  /**
   * @param {number} index
   * @param {MouseEvent & { currentTarget: Element }} event
   */
  function pointLink(index, event) {
    spot = pointerTip(event);
    if (index === pointed) return;
    active = -1;
    pointed = index;
    dispatch("hover", linkDetail(chord.ribbons[index]));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const name = names[index];
    selected = selected === name ? null : name;
    dispatch("select", {
      ...nameDetail(index),
      links: chord.ribbons
        .filter((link) => link.source === index || link.target === index)
        .map(linkDetail),
      originalEvent,
    });
  }

  /** @type {(index: number, at: typeof pointed, place: typeof spot) => import("../Chart/context.js").ChartTip | null} */
  $: tipOf = (index, at, place) => {
    if (!place) return null;
    if (at >= 0) {
      const { source: from, target: to, forward, backward } = chord.ribbons[at];
      const row = (
        /** @type {number} */ start,
        /** @type {number} */ end,
        /** @type {number} */ amount,
      ) => ({
        label: `${names[start]} → ${names[end]}`,
        value: write(amount),
        color: colorOf(names[start]),
      });
      return {
        ...place,
        title: "",
        rows: [
          row(from, to, forward),
          ...(backward > 0 ? [row(to, from, backward)] : []),
        ],
      };
    }
    if (index < 0) return null;
    const { name, sent, received } = chord.groups[index];
    return {
      ...place,
      title: name,
      rows: [
        { label: headers.sent, value: write(sent) },
        { label: headers.received, value: write(received) },
      ],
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
  empty={links.length === 0}
  scrolls
  width={circle.width}
  height={links.length > 0 ? circle.height : diameter}
  {stops}
  {active}
  size={described.size}
  summary={summary ? described.summary : ""}
  tip={tipOf(active, pointed, spot)}
  table={() => ({
    columns,
    rows: chord.groups.map(({ name, sent }) => ({
      key: name,
      name,
      cells: [
        ...names.map((to) => {
          const amount = amountOf(name, to);
          return amount === null ? "" : write(amount);
        }),
        write(sent),
      ],
    })),
  })}
  read={() => ({
    columns,
    rows: chord.groups.map(({ name, sent }) => [
      name,
      ...names.map((to) => amountOf(name, to)),
      sent,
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
    class:bx--viz-flow__name={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-flow--active={active >= 0 || pointed >= 0}
    transform="translate({circle.cx} {circle.cy})"
    on:mouseleave={() => setActive(-1)}
  >
    {#each chord.ribbons as ribbon, i (`${ribbon.source} ${ribbon.target}`)}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <path
        class:bx--viz-flow__link={true}
        class:bx--viz-flow__link--chord={true}
        class:bx--viz-flow__link--active={i === pointed ||
          ribbon.source === active ||
          ribbon.target === active}
        style:--bx-viz-color={colorOf(names[ribbon.source])}
        d={ribbonPath(ribbon, circle.radius)}
        on:mousemove={(event) => pointLink(i, event)}
        on:mouseleave={() => setActive(-1)}
      />
    {/each}
    {#each chord.groups as group, i (group.name)}
      {@const { lines, x, y, anchor } = circle.labels[i]}
      {@const isSelected = selectable && group.name === selected}
      {@const arc = groupArc(group, circle.radius)}
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g
        class:bx--viz-flow--selectable={selectable}
        on:mousemove={(event) => pointName(i, event)}
        on:mouseleave={() => setActive(-1)}
        on:click={(event) => select(i, event)}
      >
        {#if isSelected}
          <path class:bx--viz-flow__selection={true} d={arc} />
        {/if}
        <path
          class:bx--viz-flow__bar={true}
          class:bx--viz-flow__bar--selected={isSelected}
          style:--bx-viz-color={colorOf(group.name)}
          d={arc}
        />
        {#each lines as text, line (`${line} ${text}`)}
          <text
            class:bx--viz-flow__name={true}
            {x}
            y={y + (2 * line - lines.length + 1) * HALF_LINE}
            dy="0.32em"
            text-anchor={anchor}
            >{text}{#if circle.hasValues && line === lines.length - 1}<tspan
                class:bx--viz-flow__value={true}
                dx={SPACE}>{write(group.sent)}</tspan
              >{/if}</text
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
