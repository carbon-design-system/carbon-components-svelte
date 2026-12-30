<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ id: string; row: string; state: string; from: number; to: number; duration: number; datum: T; index: number } | null} hover Fires when the pointer or the focus enters a span, and with `null` when it leaves.
   * @event {{ id: string; row: string; state: string; from: number; to: number; duration: number; datum: T; index: number; originalEvent: Event }} select Fires when a span is activated by click, Enter, or Space. Requires `selectable`.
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

  /** Specify what the rows are, for the header a screen reader hears */
  export let rowHeader = "Row";

  /**
   * Override the words of the tooltip and of the CSV file.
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
   * Set to `true` to show a toolbar with a download, or pass the toolbar's
   * own props, such as `filename` or `copy`. The chart is a table already.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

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

  import { createEventDispatcher, onMount } from "svelte";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth as textWidth } from "../Chart/label-layout.js";
  import { joinSync } from "../Chart/sync.js";
  import { toAccessor } from "../utils/accessor.js";
  import { formatDuration } from "../utils/format-compact.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
  } from "../utils/page-colors.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { stateShape } from "../utils/state-shape.js";
  import { timeAxis } from "../utils/time-ticks.js";
  import { categoricalColors, onColor } from "../utils/tokens.js";
  import { buildStateTimeline } from "./state-timeline-geometry.js";

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  const ROW = { sm: 8, md: 20, lg: 28 };
  const ROW_GAP = 4;
  const AXIS = 24;
  const LABEL_GAP = 8;
  /** Where the plot of a `Chart` ends too, so the times line up. */
  const END = 16;
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 64;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  let focusedIndex = 0;
  /** The span under the pointer or the keys. */
  let hoveredId = "";

  /**
   * The moment under the pointer, here or in a chart with the same `syncId`.
   * @type {number | null}
   */
  let cursor = null;

  /** @type {ReturnType<typeof joinSync> | null} */
  let channel = null;
  let mounted = false;

  onMount(() => {
    mounted = true;
    return () => channel?.leave();
  });

  $: if (mounted) join(syncId);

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
  $: length = timeline.domain[1] - timeline.domain[0];
  $: ready = !loading && !error && timeline.rows.length > 0;
  $: count = ready ? timeline.rows.length : placeholderRows;
  $: rowSize = Math.max(
    ROW[size],
    Math.min(MAX_ROW, (room - AXIS) / count - ROW_GAP),
  );
  $: layoutWidth = measured || 640;
  $: side =
    labelWidth ??
    Math.min(
      layoutWidth * 0.4,
      Math.max(
        END,
        ...timeline.rows.map(({ key }) => LABEL_GAP + textWidth(key)),
      ),
    );
  $: plotWidth = Math.max(40, layoutWidth - side - END);
  $: axisTicks = timeAxis(timeline.domain, plotWidth, {
    measure: textWidth,
    locale,
    utc,
  });
  $: cursorAt =
    cursor === null ? -1 : ((cursor - timeline.domain[0]) / length) * 100;
  $: writeTimes = getDateTimeFormatter(locale, {
    dateStyle: "medium",
    ...(timeline.timed && { timeStyle: "short" }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: describe = (
    /** @type {{ state: string; from: number; to: number; duration: number }} */ span,
  ) =>
    `${span.state}, ${writeTimes.formatRange(span.from, span.to)}, ${formatDuration(span.duration, { locale })}`;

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
  $: tabStopIndex = Math.min(focusedIndex, Math.max(all.length - 1, 0));
  $: headers = {
    state: "State",
    start: "Start",
    end: "End",
    duration: "Duration",
    ...headerLabels,
  };
  $: tip = tipOf(
    all.find(({ id }) => id === hoveredId),
    {
      headers,
      rowIndex: timeline.rows.findIndex(({ spans }) =>
        spans.some(({ id }) => id === hoveredId),
      ),
      left: side,
      plot: plotWidth,
      width: layoutWidth,
      height: rowSize + ROW_GAP,
      writeTime: (time) => writeTimes.format(time),
      locale,
    },
  );
  $: readRows = () => ({
    columns: [rowHeader, headers.state, headers.start, headers.end],
    rows: all.map((span) => [
      span.row,
      span.state,
      new Date(span.from).toISOString(),
      new Date(span.to).toISOString(),
    ]),
  });

  /**
   * @param {string} key
   * @param {Record<string, string>} context
   */
  function isMarked(key, context) {
    return key in context && context[key] !== CONTEXT_COLOR;
  }

  /** @param {string | undefined} id */
  function join(id) {
    channel?.leave();
    cursor = null;
    channel = id
      ? joinSync(id, (message) => {
          if (message.kind === "hover") cursor = message.x;
        })
      : null;
  }

  /** @param {MouseEvent & { currentTarget: HTMLElement }} event */
  function onTrackMove(event) {
    if (!channel) return;
    const box = event.currentTarget.getBoundingClientRect();
    const part = Math.max(
      0,
      Math.min(1, (event.clientX - box.left) / box.width),
    );
    cursor = timeline.domain[0] + part * length;
    channel.publish({ kind: "hover", x: cursor, shown: true });
  }

  function onTrackLeave() {
    if (!channel) return;
    cursor = null;
    channel.publish({ kind: "hover", x: null, shown: false });
  }

  /** @param {typeof all[number]} span */
  function detail({ start: _start, width: _width, ...span }) {
    return span;
  }

  /**
   * @param {typeof all[number] | undefined} span
   * @param {{ headers: typeof headers; rowIndex: number; left: number; plot: number; width: number; height: number; writeTime: (time: number) => string; locale: string | undefined }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(span, by) {
    if (!span) return null;
    const middle = (span.start + span.width / 2) / 100;
    return {
      x: (by.left + middle * by.plot) / by.width,
      y: [by.rowIndex * by.height, (by.rowIndex + 1) * by.height],
      title: span.state,
      rows: [
        { label: by.headers.start, value: by.writeTime(span.from) },
        { label: by.headers.end, value: by.writeTime(span.to) },
        {
          label: by.headers.duration,
          value: formatDuration(span.duration, { locale: by.locale }),
        },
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
    focusedIndex = all.indexOf(span);
    dispatch("select", { ...detail(span), originalEvent });
  }
</script>

<ChartFrame
  bind:ref
  drawn={false}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={timeline.rows.length === 0}
  height={ready ? 0 : count * (rowSize + ROW_GAP) + AXIS}
  {tip}
  read={readRows}
  legend={legend
    ? timeline.states.map((key) => ({ label: key, ...looks[key] }))
    : []}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
>
  <!-- Time runs left to right in every direction, as in Chart. -->
  <table
    class:bx--viz-timeline={true}
    dir="ltr"
    aria-label={title || undefined}
    style:--bx-viz-row="{rowSize}px"
    use:rovingButtons={{
      enabled: selectable,
      selector: ".bx--viz-timeline__button",
      orientation: "grid",
      getActiveIndex: () => tabStopIndex,
      onMove: (index) => {
        focusedIndex = index;
      },
    }}
  >
    <!-- The head is out of the layout, so it can't size the columns. -->
    <colgroup>
      <col style:width="{side}px" />
      <col />
    </colgroup>
    <thead class:bx--visually-hidden={true}>
      <tr>
        <th scope="col">{rowHeader}</th>
        <th scope="col"
          >{writeTimes.formatRange(timeline.domain[0], timeline.domain[1])}</th
        >
      </tr>
    </thead>
    <tbody>
      {#each timeline.rows as { key, spans } (key)}
        <tr>
          <th
            scope="row"
            class:bx--viz-timeline__name={true}
            class:bx--viz-timeline__name--strong={isMarked(key, grays)}
            use:overflowTitle><bdi>{key}</bdi></th
          >
          <td class:bx--viz-timeline__cell={true}>
            <!-- svelte-ignore a11y-no-static-element-interactions -->
            <div
              class:bx--viz-timeline__track={true}
              on:mousemove={onTrackMove}
              on:mouseleave={onTrackLeave}
            >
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
                    focusedIndex = all.indexOf(span);
                    hover(span);
                  }}
                  on:blur={() => hover(null)}
                  on:keydown={onKeydown}
                >
                  {#if !selectable}
                    <span class:bx--visually-hidden={true}>{text}</span>
                  {/if}
                  {#if labels && size !== "sm" && shape !== "thin"}
                    <span
                      class:bx--viz-timeline__state={true}
                      aria-hidden="true">{span.state}</span
                    >
                  {/if}
                </svelte:element>
              {/each}
              {#if cursorAt >= 0 && cursorAt <= 100}
                <span
                  class:bx--viz-timeline__cursor={true}
                  style:left="{cursorAt}%"
                ></span>
              {/if}
            </div>
          </td>
        </tr>
      {/each}
    </tbody>
    <tfoot aria-hidden="true">
      <tr>
        <td></td>
        <td class:bx--viz-timeline__cell={true}>
          <div class:bx--viz-timeline__axis={true}>
            {#each axisTicks as { value, x, label } (value)}
              <span
                class:bx--viz-timeline__tick={true}
                style:left="{(x / plotWidth) * 100}%">{label}</span
              >
            {/each}
          </div>
        </td>
      </tr>
    </tfoot>
  </table>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
