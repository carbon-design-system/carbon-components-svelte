<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("../utils/sum-parts.js").PartItem<T> | null} hover Fires when the pointer or a key moves to another circle, and with `null` when it leaves.
   * @event {import("../utils/sum-parts.js").PartItem<T> & { originalEvent: Event }} select Fires when a circle is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows. Rows with the same label and group are summed. A value
   * of zero or less has no area, so it is left out.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the value from a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify how to read the name of a circle from a row.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let label;

  /**
   * Specify how to read the group of a row. Circles of a group are inside
   * of one ring and share its color.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify the diameter in pixels. A narrower place makes it smaller */
  export let diameter = 320;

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
   * Specify a fixed color per group, or per label without `group`.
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

  /** Set to `true` to make circles selectable */
  export let selectable = false;

  /**
   * Specify the selected circle, as `"group/label"`, or as its label without
   * `group`.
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
   * @type {{ label?: string; group?: string; value?: string; share?: string }}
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
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { PART_WORDS } from "../utils/describe-parts.js";
  import { dropRepeats } from "../utils/fit-text.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import {
    getPageColors,
    pinnedColor,
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { pointerTip } from "../utils/pointer-tip.js";
  import { circleText, LINE_HEIGHT } from "./circle-text.js";
  import { buildPack } from "./pack-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the circle under the pointer or the keys, or -1. */
  let active = -1;
  /**
   * Where the pointer is, or `null` for the keys.
   * @type {ReturnType<typeof pointerTip> | null}
   */
  let pointer = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure | undefined} */
  let widthOf;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: widest = room || diameter;
  $: side = Math.min(measured || widest, widest);
  $: groupOf = group === undefined ? undefined : toAccessor(group);
  $: keys = groupOf ? listGroups(data, groupOf) : [];
  $: pinned = { ...$pageColors, ...colors };
  $: groupColors = colorGroups(keys, palette, pinned);
  $: hiddenKeys = new Set(hidden.map(String));
  // Packed at the full diameter and scaled to the place, so a resize never
  // packs the circles again.
  $: pack = buildPack(groupOf ? dropGroups(data, groupOf, hiddenKeys) : data, {
    value: toAccessor(value),
    label: toAccessor(label),
    group: groupOf,
    side: widest,
  });
  $: scale = side / widest;
  $: write = resolveFormat(format, effectiveLocale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale: effectiveLocale, digits: 0 });
  $: circles = pack.circles.map((circle) => ({
    ...circle,
    cx: circle.cx * scale,
    cy: circle.cy * scale,
    r: circle.r * scale,
    color:
      circle.group === null
        ? groupOf
          ? undefined
          : pinnedColor(pinned, circle.label, SINGLE_COLOR)
        : groupColors.get(circle.group),
    amount: write(circle.value),
    part: writeShare(circle.share),
  }));
  $: texts = dropRepeats(
    circles.map(({ label: name, amount, r }) =>
      circleText(name, amount, r, widthOf),
    ),
    circles.map((circle) => circle.label),
  );
  // A circle can go while the pointer is on it.
  $: if (active >= circles.length) active = -1;
  $: hovered = circles[active];
  $: stops = circles.map((circle) =>
    [
      `${circle.label}: ${circle.amount}`,
      circle.part,
      ...(circle.group === null ? [] : [circle.group]),
      ...(selectable && circle.id === selected ? [words.selected] : []),
    ].join(", "),
  );
  $: words = { ...PART_WORDS, ...(typeof summary === "object" && summary) };
  $: size = words.size(circles.length, write(pack.total), effectiveLocale);
  $: largest = pack.circles.reduce(
    (most, circle) => (most && most.value >= circle.value ? most : circle),
    pack.circles[0],
  );
  $: headers = {
    label: "Name",
    group: "Group",
    value: "Value",
    share: "Share",
    ...headerLabels,
  };
  $: columns = [
    headers.label,
    ...(groupOf ? [headers.group] : []),
    headers.value,
    headers.share,
  ];

  /** @param {number} index */
  function detail(index) {
    const { cx: _cx, cy: _cy, r: _r, ...item } = pack.circles[index];
    return item;
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index < 0 ? null : detail(index));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable) return;
    const item = detail(index);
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
  empty={circles.length === 0}
  width={side}
  height={side}
  diameter={widest}
  {stops}
  {active}
  {size}
  summary={summary && largest
    ? `${size} ${words.largest(largest.label, write(largest.value))}`
    : ""}
  tip={hovered
    ? {
        ...(pointer ?? {
          x: hovered.cx / side,
          y: [hovered.cy, hovered.cy],
        }),
        title: hovered.group ?? "",
        rows: [
          {
            label: hovered.label,
            value: `${hovered.amount} (${hovered.part})`,
            color: hovered.color,
          },
        ],
      }
    : null}
  groups={legend && groupOf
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
    textColumns: groupOf ? 2 : 1,
    rows: circles.map((circle) => ({
      key: circle.id,
      name: circle.label,
      cells: [
        ...(groupOf ? [circle.group ?? ""] : []),
        circle.amount,
        circle.part,
      ],
    })),
  })}
  read={() => ({
    columns,
    rows: circles.map((circle) => [
      circle.label,
      ...(groupOf ? [circle.group ?? ""] : []),
      circle.value,
      circle.share,
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:step={({ detail: { index } }) => {
    pointer = null;
    setActive(index);
  }}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  {#each pack.rings as ring (ring.key)}
    <circle
      class:bx--viz-pack__ring={true}
      cx={ring.cx * scale}
      cy={ring.cy * scale}
      r={ring.r * scale}
    />
  {/each}
  <text
    class:bx--viz-pack__text={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  {#each circles as circle, index (circle.id)}
    {@const text = texts[index]}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      class:bx--viz-pack__circle={true}
      class:bx--viz-pack__circle--selectable={selectable}
      class:bx--viz-pack__circle--active={index === active}
      class:bx--viz-pack__circle--selected={selectable &&
        circle.id === selected}
      style:--bx-viz-color={circle.color}
      on:mouseenter={() => setActive(index)}
      on:mousemove={(event) => (pointer = pointerTip(event))}
      on:mouseleave={() => setActive(-1)}
      on:click={(event) => select(index, event)}
    >
      <circle
        class:bx--viz-pack__area={true}
        cx={circle.cx}
        cy={circle.cy}
        r={circle.r}
      />
      {#if text.name}
        <text
          class:bx--viz-pack__text={true}
          x={circle.cx}
          y={circle.cy - (text.value ? LINE_HEIGHT / 2 : 0)}
          dy="0.32em"
          text-anchor="middle"
          ><tspan>{text.name}</tspan>{#if text.value}<tspan
              x={circle.cx}
              dy={LINE_HEIGHT}>{text.value}</tspan
            >{/if}</text
        >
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
</ChartFrame>
