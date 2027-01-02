<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ id: string; row: string; state: string; from: number; to: number; duration: number; datum: T; index: number } | null} hover Fires when the pointer or the focus enters a span, and with `null` when it leaves.
   * @event {{ id: string; row: string; state: string; from: number; to: number; duration: number; datum: T; index: number; originalEvent: Event }} select Fires when a span is activated by click, Enter, or Space. Requires `selectable`.
   */

  /** @typedef {import("../utils/side-columns.js").SideColumn} StateTimelineColumn */

  /** @typedef {import("../utils/closed-time.js").ClosedTime} ClosedTime */

  /**
   * @slot {{ row: string; column: StateTimelineColumn; value: any; formattedValue: string }} cell
   */

  /** @restProps {figure} */

  /**
   * Specify the spans, one entry for each stretch of time in one state.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the row of a span: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let row;

  /**
   * Specify how to read the state of a span.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let state;

  /**
   * Specify how to read when a span starts: a `Date`, a timestamp, or an ISO
   * date string.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string)}
   */
  export let start;

  /**
   * Specify how to read when a span ends.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string)}
   */
  export let end;

  /**
   * Specify the color of each state, in the order of the legend. `"success"`,
   * `"warning"`, `"error"`, `"info"` and `"neutral"` also give a span its
   * shape. A state without a color takes one of `palette`.
   * @type {Record<string, import("../utils/tokens.js").VizColor>}
   */
  export let states = {};

  /**
   * Specify the colors of states that `states` leaves out: `"distinct"`, or
   * one of Carbon's categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify the rows or the states that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the day */
  export let subtitle = "";

  /**
   * Specify the first and the last moment shown. Defaults to the earliest
   * start and the latest end.
   * @type {readonly [Date | number | string, Date | number | string] | undefined}
   */
  export let domain = undefined;

  /** Set to `true` to read and write times in UTC */
  export let utc = false;

  /**
   * Specify columns to write beside the time, such as when a job runs next.
   * `key` names the field of `rowData` to read, and `place: "start"` puts a
   * column before the time. In a chart below 480 pixels, they are in the
   * tooltip.
   * @type {ReadonlyArray<StateTimelineColumn>}
   */
  export let columns = [];

  /**
   * Specify the fields of each row, which `columns` reads: an object with the
   * names of the rows as keys, or a function that gets the name.
   * @type {Record<string, object> | ((row: string) => object | null | undefined) | undefined}
   */
  export let rowData = undefined;

  /**
   * Specify the time in which nothing happens, such as a service window: a
   * band behind all rows. A day without a time counts to its end.
   * @type {ReadonlyArray<ClosedTime>}
   */
  export let closed = [];

  /**
   * Specify the height of a row: 8, 20, or 28 pixels.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Set to `false` to leave the names out of the spans. A span in the color
   * `"success"`, or in a chart of the size `"sm"`, never has one.
   */
  export let labels = true;

  /**
   * Specify the room for the names of the rows, in pixels. Defaults to the
   * longest name, and to 40% of the width at most. Charts with the same room
   * share one time axis.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /**
   * Specify what the rows are. The header is visible with `columns`, and a
   * screen reader always hears it.
   */
  export let rowHeader = "Row";

  /**
   * Override the words of the tooltip, of the table and of the CSV file.
   * @type {{ state?: string; start?: string; end?: string; duration?: string }}
   */
  export let headerLabels = {};

  /** Set to `false` to hide the legend */
  export let legend = true;

  /** Set to `true` to make spans selectable */
  export let selectable = false;

  /**
   * Specify the selected span, as its row and its index in `data`:
   * `"Press 4/7"`.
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
  import { toAccessor } from "../utils/accessor.js";
  import { closedBands } from "../utils/closed-time.js";
  import { formatDuration } from "../utils/format-compact.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
  } from "../utils/page-colors.js";
  import { guessTime, readCell, writeCell } from "../utils/side-columns.js";
  import { stateShape } from "../utils/state-shape.js";
  import { categoricalColors, onColor } from "../utils/tokens.js";
  import TimelineRows from "./TimelineRows.svelte";
  import { buildStateTimeline } from "./state-timeline-geometry.js";
  import { AXIS, END, ROW_GAP, timelineRoom } from "./timeline-room.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  const ROW = { sm: 8, md: 20, lg: 28 };
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 64;
  const NARROW = 480;
  const HEAD = 24;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The span that had the focus last. */
  let focusedId = "";
  /** The span under the pointer or the keys. */
  let hoveredId = "";
  /** The cells of the time, once they are drawn. @type {{ start: number; size: number; row: number } | null} */
  let time = null;
  let scrolled = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  // Depends on the data and the options only, so hover never rebuilds it.
  $: timeline = buildStateTimeline(data, {
    row: toAccessor(row),
    state: toAccessor(state),
    start: toAccessor(start),
    end: toAccessor(end),
    domain,
    order: Object.keys(states),
    utc,
  });
  $: ready = !loading && !error && timeline.rows.length > 0;
  $: count = ready ? timeline.rows.length : placeholderRows;
  $: rowSize = Math.max(
    ROW[size],
    Math.min(MAX_ROW, (room - head - AXIS) / count - ROW_GAP),
  );
  // A name is higher than the smallest row.
  $: rowPitch = Math.max(rowSize, 16) + ROW_GAP;
  $: layoutWidth = measured || 640;
  $: isNarrow = layoutWidth < NARROW;
  $: hasColumns = columns.length > 0 && !isNarrow;
  $: head = hasColumns ? HEAD : 0;
  $: names = timeline.rows.map(({ key }) => key);
  $: fields = names.map((name) =>
    typeof rowData === "function" ? rowData(name) : rowData?.[name],
  );
  $: base = timelineRoom(
    hasColumns ? [rowHeader, ...names] : names,
    layoutWidth,
    labelWidth,
    columns.length > 0 ? 8 : 0,
  );
  $: guessed = hasColumns
    ? guessTime({
        columns,
        rows: fields,
        side: base.side,
        width: layoutWidth,
        end: END,
        locale: effectiveLocale,
      })
    : { start: base.side, size: base.plotWidth };
  $: plotStart = hasColumns && time ? time.start : guessed.start;
  $: plotWidth = hasColumns && time ? time.size - END : guessed.size;
  $: isScrolling = hasColumns && time !== null && time.row > layoutWidth + 1;
  $: allBands = closedBands(closed, timeline.domain, utc);
  $: bands = allBands.filter(({ label }) => label || !isNarrow);
  $: closedNames = [
    ...new Set(allBands.flatMap(({ label }) => (label ? [label] : []))),
  ];
  $: writeTimes = getDateTimeFormatter(effectiveLocale, {
    dateStyle: "medium",
    ...(timeline.timed && { timeStyle: "short" }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: describe = (
    /** @type {{ state: string; from: number; to: number; duration: number }} */ span,
  ) =>
    `${span.state}, ${writeTimes.formatRange(span.from, span.to)}, ${formatDuration(span.duration, { locale: effectiveLocale })}`;

  $: pinned = { ...$pageColors, ...states };
  $: grays = contextColors(
    [...timeline.rows.map(({ key }) => key), ...timeline.states],
    highlight,
  );
  $: marksRows = timeline.rows.some(({ key }) => isMarked(key, grays));
  $: marksStates = timeline.states.some((key) => isMarked(key, grays));
  $: palettes = categoricalColors(timeline.states.length, palette);
  $: looks = Object.fromEntries(
    timeline.states.map((key, i) => {
      const color =
        marksStates && !isMarked(key, grays)
          ? CONTEXT_COLOR
          : /** @type {string} */ (pinnedColor(pinned, key, palettes[i]));
      return [key, { color, shape: stateShape(pinned[key]) }];
    }),
  );
  $: all = timeline.rows.flatMap(({ spans }) => spans);
  $: tabStopIndex =
    [focusedId, selected]
      .map((key) => all.findIndex(({ id }) => id === key))
      .find((index) => index >= 0) ?? 0;
  $: headers = {
    state: "State",
    start: "Start",
    end: "End",
    duration: "Duration",
    ...headerLabels,
  };
  $: hoveredRow = timeline.rows.findIndex(({ spans }) =>
    spans.some(({ id }) => id === hoveredId),
  );
  $: tip = tipOf(
    all.find(({ id }) => id === hoveredId),
    {
      headers,
      rowIndex: hoveredRow,
      // With columns, a phone has their values here.
      values: (isNarrow ? columns : [])
        .map((column) => ({
          label: column.header,
          value: writeCell(
            column,
            readCell(column, fields[hoveredRow]),
            effectiveLocale,
          ),
        }))
        .filter(({ value }) => value),
      left: plotStart - scrolled,
      top: head,
      plot: plotWidth,
      width: layoutWidth,
      height: rowPitch,
      writeTime: (time) => writeTimes.format(time),
      locale: effectiveLocale,
    },
  );
  $: heads = [
    rowHeader,
    headers.state,
    headers.start,
    headers.end,
    ...columns.map(({ header }) => header),
  ];
  $: writeTable = () => ({
    columns: heads,
    textColumns: [
      true,
      true,
      true,
      true,
      ...columns.map(({ align }) => align !== "end"),
    ],
    rows: all.map((span) => ({
      key: span.id,
      name: span.row,
      cells: [
        span.state,
        writeTimes.format(span.from),
        writeTimes.format(span.to),
        ...columns.map(
          (column) =>
            writeCell(
              column,
              readCell(column, fields[names.indexOf(span.row)]),
              effectiveLocale,
            ) || "–",
        ),
      ],
    })),
  });
  $: readRows = () => ({
    columns: heads,
    rows: all.map((span) => [
      span.row,
      span.state,
      new Date(span.from).toISOString(),
      new Date(span.to).toISOString(),
      ...columns.map(
        (column) => readCell(column, fields[names.indexOf(span.row)]) ?? "",
      ),
    ]),
  });

  /**
   * @param {string} key
   * @param {Record<string, string>} context
   */
  function isMarked(key, context) {
    return key in context && context[key] !== CONTEXT_COLOR;
  }

  /** @param {typeof all[number]} span */
  function detail({ start: _start, width: _width, ...span }) {
    return span;
  }

  /**
   * @param {typeof all[number] | undefined} span
   * @param {{ headers: typeof headers; rowIndex: number; values: { label: string; value: string }[]; left: number; top: number; plot: number; width: number; height: number; writeTime: (time: number) => string; locale: string | undefined }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(span, by) {
    if (!span) return null;
    const middle = (span.start + span.width / 2) / 100;
    return {
      x: Math.max(0, Math.min(1, (by.left + middle * by.plot) / by.width)),
      y: [
        by.top + by.rowIndex * by.height,
        by.top + (by.rowIndex + 1) * by.height,
      ],
      title: span.state,
      rows: [
        { label: by.headers.start, value: by.writeTime(span.from) },
        { label: by.headers.end, value: by.writeTime(span.to) },
        {
          label: by.headers.duration,
          value: formatDuration(span.duration, { locale: by.locale }),
        },
        ...by.values,
      ],
    };
  }

  /** @param {typeof all[number] | null} span */
  function hover(span) {
    hoveredId = span?.id ?? "";
    dispatch("hover", span && detail(span));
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
   * @param {typeof all[number]} span
   * @param {Event} originalEvent
   */
  function select(span, originalEvent) {
    selected = selected === span.id ? null : span.id;
    focusedId = span.id;
    dispatch("select", { ...detail(span), originalEvent });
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
  height={ready ? 0 : head + count * rowPitch + AXIS}
  {tip}
  table={writeTable}
  read={readRows}
  legend={legend
    ? [
        ...timeline.states.map((key) => ({ label: key, ...looks[key] })),
        ...closedNames.map((label) => ({
          label,
          color: "",
          shape: /** @type {const} */ ("closed"),
        })),
      ]
    : []}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
>
  <TimelineRows
    rows={names.map((key, i) => ({
      key,
      strong: isMarked(key, grays),
      fields: fields[i],
    }))}
    domain={timeline.domain}
    room={{ side: base.side, plotWidth }}
    {columns}
    isBeside={hasColumns}
    {isScrolling}
    bind:scrolled
    onPlace={(place) => {
      time = place;
    }}
    {bands}
    closedText={allBands
      .filter(({ label }) => label)
      .map(
        ({ label, from, last }) =>
          `${label}, ${writeTimes.formatRange(from, last)}`,
      )
      .join("; ")}
    {rowSize}
    {title}
    {rowHeader}
    range={writeTimes.formatRange(timeline.domain[0], timeline.domain[1])}
    {syncId}
    {utc}
    locale={effectiveLocale}
    roving={{
      enabled: selectable,
      selector: ".bx--viz-timeline__button",
      orientation: "grid",
      getActiveIndex: () => tabStopIndex,
      onMove: (index) => {
        focusedId = all[index].id;
      },
    }}
    let:index
  >
    {@const { key, spans } = timeline.rows[index]}
    {#each spans as span (span.id)}
      {@const { color, shape } = looks[span.state]}
      {@const gray = marksRows && !isMarked(key, grays)}
      {@const text = describe(span)}
      <!-- A button when it can be picked. -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <svelte:element
        this={selectable ? "button" : "span"}
        type={selectable ? "button" : undefined}
        class:bx--viz-timeline__span={true}
        class:bx--viz-timeline__button={selectable}
        class:bx--viz-timeline__span--selected={selectable &&
          span.id === selected}
        class:bx--viz-shape--thin={shape === "thin"}
        class:bx--viz-shape--striped={shape === "striped"}
        class:bx--viz-shape--hollow={shape === "hollow"}
        class:bx--viz-shape--outline={shape === "outline"}
        tabindex={selectable
          ? all.indexOf(span) === tabStopIndex
            ? 0
            : -1
          : undefined}
        aria-pressed={selectable ? span.id === selected : undefined}
        aria-label={selectable ? text : undefined}
        style:--bx-viz-color={gray ? CONTEXT_COLOR : color}
        style:--bx-viz-on={gray ? undefined : onColor(color)}
        style:left="{span.start}%"
        style:width="{span.width}%"
        on:click={(/** @type {MouseEvent} */ event) => {
          if (selectable) select(span, event);
        }}
        on:mouseenter={() => hover(span)}
        on:mouseleave={() => hover(null)}
        on:focus={() => {
          focusedId = span.id;
          hover(span);
        }}
        on:blur={() => hover(null)}
        on:keydown={onKeydown}
      >
        {#if !selectable}
          <span class:bx--visually-hidden={true}>{text}</span>
        {/if}
        {#if labels && size !== "sm" && shape !== "thin"}
          <span class:bx--viz-timeline__state={true} aria-hidden="true"
            >{span.state}</span
          >
        {/if}
      </svelte:element>
    {/each}
    <svelte:fragment
      slot="cell"
      let:row={name}
      let:column
      let:value
      let:formattedValue
    >
      <slot name="cell" row={name} {column} {value} {formattedValue}
        ><bdi>{formattedValue}</bdi></slot
      >
    </svelte:fragment>
  </TimelineRows>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
