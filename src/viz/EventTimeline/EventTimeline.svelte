<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ events: ReadonlyArray<{ id: string; row: string; kind: string; label: string; at: number; datum: T; index: number }> } | null} hover Fires when the pointer or the focus enters a mark, with every event it stands for, and with `null` when it leaves.
   * @event {{ events: ReadonlyArray<{ id: string; row: string; kind: string; label: string; at: number; datum: T; index: number }>; originalEvent: Event }} select Fires when a mark is activated by click, Enter, or Space. Requires `selectable`.
   */

  /** @restProps {figure} */

  /**
   * Specify the events, one entry for each.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read when an event happened: a property name or a function
   * that returns a `Date`, a timestamp, or an ISO date string.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string)}
   */
  export let at;

  /**
   * Specify how to read the kind of an event, which sets its color. Each kind
   * has a row of its own, unless `row` is set. Then a shape and the legend tell
   * the kinds apart.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let kind = undefined;

  /**
   * Specify how to read the row of an event, such as a machine. Defaults to
   * `kind`.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let row = undefined;

  /**
   * Specify how to read what happened, for the tooltip and for screen readers.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify the color of each kind, in the order of the legend. A kind without
   * a color takes one of `palette`.
   * @type {Record<string, import("../utils/tokens.js").VizColor>}
   */
  export let kinds = {};

  /**
   * Specify the colors of kinds that `kinds` leaves out: `"distinct"`, or one
   * of Carbon's categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the week */
  export let subtitle = "";

  /**
   * Specify the first and the last moment shown. Defaults to the first and the
   * last event.
   * @type {readonly [Date | number | string, Date | number | string] | undefined}
   */
  export let domain = undefined;

  /** Set to `true` to read and write times in UTC */
  export let utc = false;

  /**
   * Specify the size of a mark: 8, 12, or 16 pixels. The smallest has no
   * numbers.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the room for the names of the rows, in pixels. Defaults to the
   * longest name, and to 40% of the width at most. Charts with the same room
   * share one time axis.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /** Specify what the rows are, for the header a screen reader hears */
  export let rowHeader = "Row";

  /**
   * Override the words of the tooltip, of the table and the CSV file, and for
   * screen readers.
   * @type {Partial<import("./event-words.js").EventWords>}
   */
  export let words = {};

  /** Set to `false` to hide the legend, which shows only with a `row` */
  export let legend = true;

  /** Set to `true` to make marks selectable */
  export let selectable = false;

  /**
   * Specify the selected event, as its row and its index in `data`:
   * `"Alarms/7"`. The mark that stands for it is outlined.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Share the hovered moment with every chart that has the same id.
   * @type {string | undefined}
   */
  export let syncId = undefined;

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
   * Specify how many rows the chart leaves room for while it has no data, so
   * it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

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
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { symbolPath, SYMBOLS } from "../Chart/shapes.js";
  import TimelineRows from "../StateTimeline/TimelineRows.svelte";
  import { buildStateTimeline } from "../StateTimeline/state-timeline-geometry.js";
  import {
    AXIS,
    ROW_GAP,
    timelineRoom,
  } from "../StateTimeline/timeline-room.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getPageColors, pinnedColor } from "../utils/page-colors.js";
  import { categoricalColors } from "../utils/tokens.js";
  import { mergeEvents } from "./event-marks.js";
  import { EVENT_WORDS } from "./event-words.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  const MARK = { sm: 8, md: 12, lg: 16 };
  const ROW = { sm: 16, md: 24, lg: 32 };
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 64;
  const DAY = 86_400_000;
  /** Half of the widest mark for one event or a few. */
  const HALF = 8;
  /** How many events a tooltip or a sentence lists before it counts the rest. */
  const MOST_LISTED = 6;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The first event of the mark that had the focus last. */
  let focusedId = "";
  /** The mark under the pointer or the keys. */
  let hoveredId = "";

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: texts = { ...EVENT_WORDS, ...words };
  $: writeCount = resolveFormat({}, effectiveLocale);
  $: writeShortCount = resolveFormat(undefined, effectiveLocale);
  $: kindOf = orElse(kind, texts.label);
  $: hasKinds = row !== undefined && kind !== undefined;
  // An event is a span that ends when it starts. Depends on the data and the
  // options only, so hover never rebuilds it.
  $: timeline = buildStateTimeline(data, {
    row: row === undefined ? kindOf : orElse(row, ""),
    state: kindOf,
    start: toAccessor(at),
    end: toAccessor(at),
    domain,
    order: Object.keys(kinds),
    utc,
  });
  $: ready = !loading && !error && timeline.rows.length > 0;
  $: count = ready ? timeline.rows.length : placeholderRows;
  $: rowSize = Math.max(
    ROW[size],
    Math.min(MAX_ROW, (room - AXIS) / count - ROW_GAP),
  );
  $: layoutWidth = measured || 640;
  // Without a domain, the axis starts before the first mark.
  $: hasEarlyMark =
    domain !== undefined &&
    timeline.rows.some(
      ({ spans }) => (spans[0]?.start / 100) * layoutWidth * 0.6 < HALF,
    );
  $: ({ side, plotWidth } = timelineRoom(
    timeline.rows.map(({ key }) => key),
    layoutWidth,
    labelWidth,
    hasEarlyMark ? HALF : 0,
  ));
  $: mark = MARK[size];
  // 7.5 is a digit of the count, and 10 is what is around it.
  $: widthOf = (/** @type {number} */ many) =>
    many === 1
      ? mark
      : size === "sm"
        ? 16
        : Math.max(16, 10 + 7.5 * writeShortCount(many).length);
  $: axis = domain
    ? timeline.domain
    : widen(timeline.domain, mark / 2 / plotWidth);
  $: rows = timeline.rows.map(({ key, spans }) => ({
    key,
    marks: mergeEvents(
      spans.map((item) => ({
        x: ((item.from - axis[0]) / (axis[1] - axis[0])) * plotWidth,
        item,
      })),
      widthOf,
    ).map(({ x, items }) => ({ id: items[0].id, x, items })),
  }));
  $: all = rows.flatMap(({ marks }) => marks);
  // How far a mark reaches over the start of the axis, towards the names.
  $: reach = domain
    ? Math.max(0, ...all.map(({ x, items }) => widthOf(items.length) / 2 - x))
    : 0;
  $: tabStopIndex =
    [focusedId, selected]
      .map((key) => all.findIndex(({ items }) => hasId(items, key)))
      .find((index) => index >= 0) ?? 0;

  $: pinned = { ...$pageColors, ...kinds };
  $: palettes = categoricalColors(timeline.states.length, palette);
  $: looks = Object.fromEntries(
    timeline.states.map((key, i) => [
      key,
      {
        color: /** @type {string} */ (pinnedColor(pinned, key, palettes[i])),
        symbol: hasKinds ? SYMBOLS[i % SYMBOLS.length] : SYMBOLS[0],
      },
    ]),
  );

  // An alarm must not hide in a mark for several kinds.
  $: colorOf = (/** @type {typeof all[number]["items"]} */ items) => {
    const loud = items.every(({ state }) => state === items[0].state)
      ? items[0]
      : ["error", "warning"]
          .map((tone) => items.find(({ state }) => pinned[state] === tone))
          .find(Boolean);
    return loud && looks[loud.state].color;
  };

  $: writeTime = getDateTimeFormatter(effectiveLocale, {
    dateStyle: "medium",
    ...(timeline.timed && { timeStyle: "short" }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: writeShort = getDateTimeFormatter(effectiveLocale, {
    month: "short",
    day: "numeric",
    ...(timeline.timed && { hour: "numeric", minute: "2-digit" }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: detailOf = (
    /** @type {typeof all[number]["items"][number]} */ {
      id,
      row: ownRow,
      state,
      from,
      datum,
      index,
    },
  ) => ({
    id,
    row: ownRow,
    kind: state,
    label:
      label === undefined ? "" : String(toAccessor(label)(datum, index) ?? ""),
    at: from,
    datum,
    index,
  });
  $: textOf = (/** @type {typeof all[number]["items"][number]} */ item) => {
    const { kind: ownKind, label: ownLabel } = detailOf(item);
    return hasKinds
      ? [ownKind, ownLabel].filter(Boolean).join(": ")
      : ownLabel || ownKind;
  };
  $: describe = (/** @type {typeof all[number]["items"]} */ items) =>
    [
      ...(items.length > 1 ? [texts.events(writeCount(items.length))] : []),
      ...items
        .slice(0, MOST_LISTED)
        .map((item) => `${textOf(item)}, ${writeTime.format(item.from)}`),
      ...(items.length > MOST_LISTED
        ? [texts.more(writeCount(items.length - MOST_LISTED))]
        : []),
    ].join(". ");

  $: tip = tipOf(hoveredId, {
    rows,
    looks,
    height: rowSize + ROW_GAP,
    xOf: (x) => (side + x) / layoutWidth,
    textOf,
    writeTime: (time) => writeShort.format(time),
    writeMore: (more) => texts.more(writeCount(more)),
  });
  $: columns = [
    rowHeader,
    ...(hasKinds ? [texts.kind] : []),
    ...(label === undefined ? [] : [texts.label]),
    texts.time,
  ];
  $: writeTable = () => ({
    columns,
    textColumns: columns.length,
    rows: timeline.rows.flatMap(({ spans }) =>
      spans.map(detailOf).map((event) => ({
        key: event.id,
        name: event.row,
        cells: [
          ...(hasKinds ? [event.kind] : []),
          ...(label === undefined ? [] : [event.label]),
          writeTime.format(event.at),
        ],
      })),
    ),
  });
  $: readRows = () => ({
    columns,
    rows: timeline.rows.flatMap(({ spans }) =>
      spans
        .map(detailOf)
        .map((event) => [
          event.row,
          ...(hasKinds ? [event.kind] : []),
          ...(label === undefined ? [] : [event.label]),
          new Date(event.at).toISOString(),
        ]),
    ),
  });

  /**
   * @param {typeof kind} accessor
   * @param {string} none
   * @returns {(datum: T, index: number) => string | number}
   */
  function orElse(accessor, none) {
    if (accessor === undefined) return () => none;
    const read = toAccessor(accessor);
    return (datum, index) => read(datum, index) ?? none;
  }

  /**
   * @param {ReadonlyArray<{ id: string }>} items
   * @param {string | null} key
   */
  function hasId(items, key) {
    return items.some(({ id }) => id === key);
  }

  /**
   * Half a mark at either end, so the first doesn't cover the names. One moment
   * is in the middle of its day.
   * @param {readonly [number, number]} range
   * @param {number} part Of the axis.
   * @returns {readonly [number, number]}
   */
  function widen([first, last], part) {
    const more =
      first === last ? DAY / 2 : ((last - first) * part) / (1 - 2 * part);
    return [first - more, last + more];
  }

  /**
   * @param {string} id
   * @param {{ rows: typeof rows; looks: typeof looks; height: number; xOf: (x: number) => number; textOf: typeof textOf; writeTime: (time: number) => string; writeMore: (count: number) => string }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(id, by) {
    const index = by.rows.findIndex(({ marks }) =>
      marks.some((each) => each.id === id),
    );
    const own = by.rows[index]?.marks.find((each) => each.id === id);
    if (!own) return null;
    const listed = own.items.slice(0, MOST_LISTED);
    return {
      x: by.xOf(own.x),
      y: [index * by.height, (index + 1) * by.height],
      title: by.rows[index].key,
      rows: [
        ...listed.map((item) => ({
          label: by.textOf(item),
          value: by.writeTime(item.from),
          color: by.looks[item.state].color,
        })),
        ...(own.items.length > listed.length
          ? [
              {
                label: by.writeMore(own.items.length - listed.length),
                value: "",
              },
            ]
          : []),
      ],
    };
  }

  /** @param {typeof all[number] | null} own */
  function hover(own) {
    hoveredId = own?.id ?? "";
    dispatch("hover", own && { events: own.items.map(detailOf) });
  }

  /**
   * Leaves a dialog around the chart open while the tooltip shows.
   * @param {KeyboardEvent} event
   */
  function onKeydown(event) {
    if (event.key !== "Escape" || !hoveredId) return;
    event.stopPropagation();
    hover(null);
  }

  /**
   * @param {typeof all[number]} own
   * @param {Event} originalEvent
   */
  function select(own, originalEvent) {
    selected = hasId(own.items, selected) ? null : own.id;
    focusedId = own.id;
    dispatch("select", { events: own.items.map(detailOf), originalEvent });
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  drawn={false}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={timeline.rows.length === 0}
  height={ready ? 0 : count * (rowSize + ROW_GAP) + AXIS}
  {tip}
  table={writeTable}
  read={readRows}
  legend={legend && hasKinds
    ? timeline.states.map((key) => ({ label: key, ...looks[key] }))
    : []}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
>
  <TimelineRows
    {rows}
    domain={axis}
    room={{ side, plotWidth }}
    {reach}
    {rowSize}
    {title}
    {rowHeader}
    range={writeTime.formatRange(timeline.domain[0], timeline.domain[1])}
    {syncId}
    {utc}
    locale={effectiveLocale}
    roving={{
      enabled: selectable,
      selector: ".bx--viz-timeline__event",
      orientation: "grid",
      getActiveIndex: () => tabStopIndex,
      onMove: (index) => {
        focusedId = all[index].id;
      },
    }}
    let:index
  >
    {#each rows[index].marks as own (own.id)}
      {@const { items } = own}
      {@const isSelected = selectable && hasId(items, selected)}
      {@const { symbol } = looks[items[0].state]}
      {@const text = describe(items)}
      <!-- A button when it can be picked. -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <svelte:element
        this={selectable ? "button" : "span"}
        type={selectable ? "button" : undefined}
        class:bx--viz-timeline__event={true}
        class:bx--viz-timeline__event--selected={isSelected}
        tabindex={selectable
          ? all.indexOf(own) === tabStopIndex
            ? 0
            : -1
          : undefined}
        aria-pressed={selectable ? isSelected : undefined}
        aria-label={selectable ? text : undefined}
        style:--bx-viz-color={colorOf(items)}
        style:left="{(own.x / plotWidth) * 100}%"
        style:width="{widthOf(items.length)}px"
        on:click={(/** @type {MouseEvent} */ event) => {
          if (selectable) select(own, event);
        }}
        on:mouseenter={() => hover(own)}
        on:mouseleave={() => hover(null)}
        on:focus={() => {
          focusedId = own.id;
          hover(own);
        }}
        on:blur={() => hover(null)}
        on:keydown={onKeydown}
      >
        {#if !selectable}
          <span class:bx--visually-hidden={true}>{text}</span>
        {/if}
        {#if items.length > 1}
          <span
            class:bx--viz-timeline__count={true}
            class:bx--viz-timeline__count--sm={size === "sm"}
            aria-hidden="true"
            >{size === "sm" ? "" : writeShortCount(items.length)}</span
          >
        {:else}
          <svg
            class:bx--viz-timeline__symbol={true}
            width={mark}
            height={mark}
            viewBox="{-mark / 2} {-mark / 2} {mark} {mark}"
            aria-hidden="true"
          >
            <path
              d={symbolPath(symbol, mark * (symbol === "circle" ? 0.5 : 0.42))}
            />
          </svg>
        {/if}
      </svelte:element>
    {/each}
  </TimelineRows>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
