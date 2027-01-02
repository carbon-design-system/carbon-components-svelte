<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ day: string; value: number | null; rows: ReadonlyArray<T>; originalEvent: Event }} select Fires when a day is activated by click, Enter, or Space. Requires `selectable`.
   */

  /** @restProps {figure} */

  /**
   * Specify the data. Entries of the same day are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the date: a property name or a function. A `Date`, a
   * timestamp, or an ISO date string.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string)}
   */
  export let date;

  /**
   * Specify how to read the value.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify the year. Defaults to the year of the latest date.
   * @type {number | undefined}
   */
  export let year = undefined;

  /**
   * Specify the first day of the week, 0 for Sunday. Defaults to the
   * locale's.
   * @type {0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let weekStart = undefined;

  /** Set to `true` to read which day a time falls on in UTC */
  export let utc = false;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the palette: a sequential hue, or a diverging palette, which is
   * centered on the middle of the domain.
   * @type {import("../utils/heat-grid.js").HeatPalette}
   */
  export let palette = "blue";

  /**
   * Specify the values at the ends of the ramp. Defaults to the lowest and
   * the highest day. A diverging palette with values on both sides of zero
   * gets as much on each side.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `false` to hide the legend */
  export let legend = true;

  /** Set to `true` to make days selectable */
  export let selectable = false;

  /**
   * Specify the selected day, as `YYYY-MM-DD`.
   * @type {string | null}
   */
  export let selected = null;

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

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /** Specify what a day without a value says */
  export let noValueText = "No data";

  /**
   * Specify what the value is called in the tooltip and the table. Defaults to
   * the name of its property.
   * @type {string | undefined}
   */
  export let valueLabel = undefined;

  /** Specify the header of the days in the table */
  export let dayHeaderText = "Day";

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

  import { createEventDispatcher, tick } from "svelte";
  import { hasModifierKey } from "../../utils/has-modifier-key.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { resolveWeekStart } from "../../utils/zoned-time.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import {
    heatColor,
    isPale,
    rampDomain,
    rampKey,
  } from "../utils/heat-grid.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { scrollRegion } from "../utils/scroll-region.js";
  import { buildCalendarGrid } from "./calendar-grid.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  const MOVES = ["wheel", "touchmove", "pointerdown", "keydown"];
  /** The months and the seven rows, in a chart of a common width. */
  const HEIGHT = 136;
  /** Shows the day after the last one, so it doesn't look cut off. */
  const PEEK = 40;

  /**
   * How many days a key moves. A column is a week.
   * @type {Record<string, number>}
   */
  const STEPS = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

  /** The day the keys were at last. */
  let focused = "";

  /**
   * The cell under the pointer or the keys, and where it is in the plot.
   * @type {{ cell: Element; x: number; y: [number, number] } | null}
   */
  let at = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: effectiveWeekStart =
    weekStart ??
    $localeContext.firstDayOfWeek ??
    /** @type {0 | 1 | 2 | 3 | 4 | 5 | 6} */ (
      resolveWeekStart(effectiveLocale)
    );
  // Depends on the data and the options only.
  $: grid = buildCalendarGrid(data, {
    date: toAccessor(date),
    value: toAccessor(value),
    year,
    weekStart: effectiveWeekStart,
    utc,
  });
  $: range = domain ?? rampDomain(grid.extent, palette);
  $: ready = !loading && !error && data.length > 0;
  $: write = resolveFormat(format, effectiveLocale);
  $: monthName = getDateTimeFormatter(effectiveLocale, {
    month: "short",
    timeZone: "UTC",
  });
  $: weekdayName = getDateTimeFormatter(effectiveLocale, {
    weekday: "short",
    timeZone: "UTC",
  });
  $: dayName = getDateTimeFormatter(effectiveLocale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  // By date: the table has the days in the order of the weekdays.
  $: stops = grid.weekdays
    .flatMap(({ days }) => days.flatMap((day) => (day ? [day.day] : [])))
    .sort();
  $: last = grid.filled[grid.filled.length - 1]?.day ?? stops[0];
  $: tabStop =
    [focused, selected].find((day) => day && stops.includes(day)) ?? last;
  $: valueName =
    valueLabel ??
    (typeof value === "string"
      ? value.charAt(0).toUpperCase() + value.slice(1)
      : "Value");
  $: longDay = getDateTimeFormatter(effectiveLocale, {
    dateStyle: "full",
    timeZone: "UTC",
  });
  $: writeTable = () => ({
    columns: [dayHeaderText, valueName],
    rows: grid.filled.map((day) => ({
      key: day.day,
      name: longDay.format(day.time),
      cells: [write(Number(day.value))],
    })),
  });
  $: readRows = () => ({
    columns: [
      typeof date === "string" ? date : "date",
      typeof value === "string" ? value : "value",
    ],
    rows: grid.filled.map((day) => [day.day, day.value]),
  });

  $: tip = tipOf(at, grid, {
    name: valueName,
    writeDay: (time) => dayName.format(time),
    writeAmount: (amount) => (amount === null ? noValueText : write(amount)),
  });

  /**
   * @param {typeof at} place
   * @param {typeof grid} current
   * @param {{ name: string; writeDay: (time: number) => string; writeAmount: (amount: number | null) => string }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(place, current, by) {
    if (!place) return null;
    const key = place.cell.getAttribute("data-day");
    const day = current.weekdays
      .flatMap(({ days }) => days)
      .find((entry) => entry?.day === key);
    if (!day) return null;
    return {
      x: place.x,
      y: place.y,
      title: by.writeDay(day.time),
      rows: [{ label: by.name, value: by.writeAmount(day.value) }],
    };
  }

  /**
   * One listener for the year. The gap between two days keeps the last one.
   * @param {Event} event
   */
  function onEnter(event) {
    const cell = /** @type {Element} */ (event.target).closest("[data-day]");
    if (cell && cell !== at?.cell) place(cell);
  }

  /** @param {Element} cell */
  function place(cell) {
    const plot = cell.closest(".bx--viz-chart__plot");
    if (!plot) return;
    const box = cell.getBoundingClientRect();
    const around = plot.getBoundingClientRect();
    at = {
      cell,
      x: (box.left + box.width / 2 - around.left) / (around.width || 1),
      y: [box.top - around.top, box.bottom - around.top],
    };
  }

  function onLeave() {
    at = null;
  }

  /** @param {KeyboardEvent & { currentTarget: HTMLElement }} event */
  function onKeydown(event) {
    if (event.key === "Escape" && at) {
      // Leaves a dialog around the chart open.
      event.stopPropagation();
      at = null;
      return;
    }
    if (!selectable || hasModifierKey(event)) return;
    const index = { Home: 0, End: stops.length - 1 }[event.key];
    const step = STEPS[event.key];
    if (index === undefined && step === undefined) return;
    event.preventDefault();
    const next = stops[index ?? stops.indexOf(tabStop) + step];
    /** @type {HTMLElement | null} */
    const button = event.currentTarget.querySelector(
      `[data-day="${next}"] > button`,
    );
    button?.focus();
  }

  /**
   * In a narrow place the year scrolls, and starts at its last day with data.
   * It stays there in a place that changes its width, until someone scrolls.
   * @param {HTMLElement} node
   * @param {string} day
   */
  function showDay(node, day) {
    let wanted = day;
    let shown = "";
    let isMoved = false;
    function show() {
      // A closed tab has no width yet.
      if (node.clientWidth === 0) return;
      if (wanted === shown && isMoved) return;
      const cell = node.querySelector(`[data-day="${wanted}"]`);
      if (!(cell instanceof HTMLElement)) return;
      shown = wanted;
      node.scrollLeft =
        cell.offsetLeft + cell.offsetWidth + PEEK - node.clientWidth;
    }
    const onMove = () => {
      isMoved = true;
    };
    // Not `scroll`, which also fires when the place gets wider.
    for (const type of MOVES)
      node.addEventListener(type, onMove, { passive: true });
    show();
    const stop = observeResize(node, show);
    return {
      /** @param {string} next */
      update(next) {
        wanted = next;
        tick().then(show);
      },
      destroy() {
        for (const type of MOVES) node.removeEventListener(type, onMove);
        stop();
      },
    };
  }

  /**
   * @param {import("./calendar-grid.js").CalendarDay<T>} day
   * @param {Event} originalEvent
   */
  function select(day, originalEvent) {
    selected = selected === day.day ? null : day.day;
    dispatch("select", {
      day: day.day,
      value: day.value,
      rows: day.rows,
      originalEvent,
    });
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
  empty={data.length === 0}
  height={ready ? 0 : HEIGHT}
  {tip}
  table={writeTable}
  read={readRows}
  ramp={legend ? rampKey(range, palette, write) : null}
  {...$$restProps}
>
  <!-- Time runs left to right in every direction, as in Chart. -->
  <div
    class:bx--viz-calendar__scroll={true}
    dir="ltr"
    use:showDay={last}
    use:scrollRegion={{ enabled: !selectable, label: title }}
    on:scroll={() => {
      if (at) place(at.cell);
    }}
  >
    <table
      class:bx--viz-calendar={true}
      aria-label={title || undefined}
      style:--bx-viz-weeks={grid.weeks}
    >
      <thead>
        <tr>
          <td class:bx--viz-calendar__weekday={true}></td>
          {#each grid.months as { time, weeks } (time)}
            <th scope="col" colspan={weeks}>{monthName.format(time)}</th>
          {/each}
        </tr>
      </thead>
      <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
      <tbody
        on:mouseover={onEnter}
        on:focusin={onEnter}
        on:mouseleave={onLeave}
        on:focusout={onLeave}
        on:keydown={onKeydown}
      >
        {#each grid.weekdays as { weekday, days } (weekday)}
          <tr>
            <th scope="row" class:bx--viz-calendar__weekday={true}>
              <!-- January 1, 2023 was a Sunday. A row is shorter than its
                   name, so every second one is drawn. -->
              <span class:bx--visually-hidden={weekday % 2 === 0}
                >{weekdayName.format(Date.UTC(2023, 0, 1 + weekday))}</span
              >
            </th>
            {#each days as day, week (day?.day ?? `${weekday}/${week}`)}
              {#if day}
                {@const text = `${dayName.format(day.time)}: ${day.value === null ? noValueText : write(day.value)}`}
                <td
                  class:bx--viz-calendar__day={true}
                  class:bx--viz-calendar__day--empty={day.value === null}
                  class:bx--viz-calendar__day--pale={day.value !== null &&
                    isPale(day.value, range, palette)}
                  class:bx--viz-calendar__day--selected={selectable &&
                    day.day === selected}
                  data-day={day.day}
                  style:--bx-viz-color={day.value === null
                    ? undefined
                    : heatColor(day.value, range, palette).color}
                >
                  {#if selectable}
                    <button
                      type="button"
                      class:bx--viz-calendar__button={true}
                      tabindex={day.day === tabStop ? 0 : -1}
                      aria-label={text}
                      aria-pressed={day.day === selected}
                      on:click={(event) => select(day, event)}
                      on:focus={() => {
                        focused = day.day;
                      }}
                    ></button>
                  {:else}
                    <span class:bx--visually-hidden={true}>{text}</span>
                  {/if}
                </td>
              {:else}
                <td class:bx--viz-calendar__pad={true}></td>
              {/if}
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
