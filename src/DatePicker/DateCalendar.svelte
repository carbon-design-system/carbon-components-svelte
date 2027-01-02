<script>
  /**
   * @event {{ value: Date }} change
   * @slot {{ date: Date; selected: boolean; today: boolean; disabled: boolean; outside: boolean }} day
   */

  import { createEventDispatcher, tick } from "svelte";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import {
    compareDays,
    formatMonthYear,
    getCalendarLocale,
    isoWeek,
  } from "./calendar-dates.js";
  import { dayClassName, dayState, toNote } from "./day-state.js";

  const localeContext = getLocaleContext();

  /**
   * The picked date.
   * @type {Date | null}
   */
  export let value = null;

  /**
   * The date the calendar treats as today. Set it when rendering on the
   * server, so the server and the browser agree.
   * @type {Date}
   */
  export let today = new Date();

  /**
   * Any day of the month on show. Defaults to the month of `value`, or
   * of `today`.
   * @type {Date}
   */
  export let month = value ?? today;

  /**
   * The first day that can be picked. The calendar doesn't go back past
   * its month.
   * @type {Date | null}
   */
  export let minDate = null;

  /**
   * The last day that can be picked. The calendar doesn't go on past its
   * month.
   * @type {Date | null}
   */
  export let maxDate = null;

  /**
   * Days that can't be picked, besides those outside `minDate` and
   * `maxDate`. Return a string to say why, such as "Year-end freeze". The
   * line below the days shows it for the day under the pointer or the focus,
   * and screen readers read it with the day.
   * @type {(date: Date) => boolean | string}
   */
  export let isDateDisabled = () => false;

  /**
   * A note for a day, such as "Two other windows". The day gets a mark, a
   * circle, or a diamond with `kind: "warning"`. The calendar has a line below
   * the days with the note of the day under the pointer or the focus, and
   * screen readers read it with the day.
   * @type {undefined | ((date: Date) => string | { text: string; kind?: "warning" } | undefined)}
   */
  export let dayNote = undefined;

  /**
   * What the mark of a note means, such as "Few times left". The line below
   * the days shows it, after the mark, while it has no note to show and a day
   * of the month has one.
   * @type {string | undefined}
   */
  export let noteLegendText = undefined;

  /**
   * A language tag such as `"de"`, or a partial locale object.
   * English when unset.
   * @type {string | Partial<import("./calendar-dates.js").CalendarLocale> | undefined}
   */
  export let locale = undefined;

  /**
   * First day of the week, 0 (Sunday) to 6 (Saturday). Defaults to the
   * locale's.
   * @type {number | undefined}
   */
  export let firstDayOfWeek = undefined;

  /** Set to `true` to show ISO week numbers. */
  export let weekNumbers = false;

  /** Accessible name of the calendar. */
  export let labelText = "Choose a date";

  /** Label of the previous month button. */
  export let previousLabelText = "Previous month";

  /** Label of the next month button. */
  export let nextLabelText = "Next month";

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  /** @type {HTMLElement | null} */
  let grid = null;

  /** The day that takes Tab focus in the grid. */
  let focusTarget = value ?? today;

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: l10n = getCalendarLocale(effectiveLocale);
  $: firstDay = effectiveFirstDay ?? l10n.firstDayOfWeek;
  $: year = month.getFullYear();
  $: monthIndex = month.getMonth();
  $: heading = formatMonthYear(month, effectiveLocale, l10n.months.longhand);
  $: weekdayLabels = [
    ...l10n.weekdays.shorthand.slice(firstDay),
    ...l10n.weekdays.shorthand.slice(0, firstDay),
  ];
  $: weeks = buildWeeks(year, monthIndex, firstDay);
  // Every input a day's state reads is named here, so Svelte 3 and 4 redo
  // the days when any of them changes.
  $: selectedDays = value ? [value] : [];
  $: closedBy = (/** @type {Date} */ date) =>
    isOutOfRange(date, minDate, maxDate) || isDateDisabled(date);
  // Everything a cell shows, worked out once per change so each cell
  // updates a handful of attributes.
  $: rows = weeks.map((week) =>
    week.map((date) => {
      const outside = date.getMonth() !== monthIndex;
      const closed = closedBy(date);
      const reason = typeof closed === "string" ? closed : "";
      const state = dayState(date, {
        selected: selectedDays,
        today,
        isEnabled: () => !closed,
      });
      const note = toNote(dayNote?.(date));
      return {
        date,
        outside,
        selected: state.selected,
        isToday: state.today,
        disabled: state.disabled,
        className: dayClassName(state, outside),
        note,
        reason,
        key: date.toDateString(),
        tabindex: compareDays(date, focusTarget) === 0 ? 0 : -1,
        label: `${l10n.weekdays.longhand[date.getDay()]}, ${l10n.months.longhand[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}${reason ? `. ${reason}` : ""}${note ? `. ${note.text}` : ""}`,
      };
    }),
  );
  $: cells = rows.flat();
  // Once there, the line stays, so the calendar keeps its height.
  let hadReason = false;
  $: if (cells.some((cell) => cell.reason)) hadReason = true;
  $: hasLine = dayNote !== undefined || hadReason;
  /** @type {string | undefined} */
  let hoveredKey;
  /** @type {string | undefined} */
  let focusedKey;
  $: lineKey = hoveredKey ?? focusedKey ?? value?.toDateString();
  $: lineCell = cells.find((cell) => cell.key === lineKey);
  $: lineText = lineCell?.reason || lineCell?.note?.text;
  $: hasLegend =
    !!noteLegendText && cells.some((cell) => cell.note && !cell.outside);
  $: canGoBack = !minDate || compareMonth(year, monthIndex, minDate) > 0;
  $: canGoForward = !maxDate || compareMonth(year, monthIndex, maxDate) < 0;
  let placedValue = value;
  $: if (value && !(placedValue && compareDays(value, placedValue) === 0)) {
    placedValue = value;
    // The arrow keys go on from the day that has the focus.
    if (!grid?.contains(document.activeElement)) focusTarget = value;
  }
  // Keep the Tab stop in the month on show.
  $: if (
    focusTarget.getFullYear() !== year ||
    focusTarget.getMonth() !== monthIndex
  ) {
    focusTarget = new Date(year, monthIndex, 1);
  }

  /**
   * Six rows of seven days, starting on `firstDay`.
   * @param {number} y
   * @param {number} m
   * @param {number} first
   */
  function buildWeeks(y, m, first) {
    const offset = (new Date(y, m, 1).getDay() - first + 7) % 7;
    return Array.from({ length: 6 }, (_, w) =>
      Array.from(
        { length: 7 },
        (_, d) => new Date(y, m, 1 - offset + w * 7 + d),
      ),
    );
  }

  /**
   * @param {number} y
   * @param {number} m
   * @param {Date} date
   */
  function compareMonth(y, m, date) {
    return y * 12 + m - (date.getFullYear() * 12 + date.getMonth());
  }

  /**
   * @param {Date} date
   * @param {Date | null} min
   * @param {Date | null} max
   */
  function isOutOfRange(date, min, max) {
    return (
      (min != null && compareDays(date, min) < 0) ||
      (max != null && compareDays(date, max) > 0)
    );
  }

  /** @param {Event} event */
  function dayOf(event) {
    return (
      /** @type {Element} */ (event.target)
        .closest("[data-date]")
        ?.getAttribute("data-date") ?? undefined
    );
  }

  /** @param {number} delta */
  function showMonth(delta) {
    month = new Date(year, monthIndex + delta, 1);
  }

  /** @param {Date} date */
  function select(date) {
    if (closedBy(date)) return;
    value = date;
    focusTarget = date;
    if (date.getMonth() !== monthIndex) month = date;
    dispatch("change", { value: date });
  }

  /** @param {Date} date */
  async function moveFocus(date) {
    focusTarget = date;
    if (date.getMonth() !== monthIndex || date.getFullYear() !== year) {
      month = date;
    }
    await tick();
    // No `focusin` when the day stands where the last one stood.
    focusedKey = date.toDateString();
    hoveredKey = undefined;
    /** @type {HTMLElement | null | undefined} */ (
      grid?.querySelector(`[data-date="${date.toDateString()}"]`)
    )?.focus?.();
  }

  /** @param {KeyboardEvent} event */
  function onKeydown(event) {
    const date = focusTarget;
    const day = (/** @type {number} */ n) =>
      new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
    // March 31 moves to the end of a shorter February, not on to March 2.
    const month = (/** @type {number} */ n) => {
      const year = date.getFullYear();
      const index = date.getMonth() + n;
      const lastDay = new Date(year, index + 1, 0).getDate();
      return new Date(year, index, Math.min(date.getDate(), lastDay));
    };
    const weekday = (date.getDay() - firstDay + 7) % 7;
    // In RTL the next day sits to the left. Read when the key arrives.
    const next = () =>
      resolveLayoutDirection($layoutDirection, grid) === "rtl" ? -1 : 1;
    /** @type {Record<string, () => Date>} */
    const moves = {
      ArrowLeft: () => day(-next()),
      ArrowRight: () => day(next()),
      ArrowUp: () => day(-7),
      ArrowDown: () => day(7),
      Home: () => day(-weekday),
      End: () => day(6 - weekday),
      PageUp: () => month(-1),
      PageDown: () => month(1),
    };
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(date);
    } else if (moves[event.key]) {
      event.preventDefault();
      moveFocus(moves[event.key]());
    }
  }
</script>

<div
  class:bx--date-picker__calendar={true}
  class:bx--date-picker__calendar--inline={true}
  class:bx--date-picker__calendar--week-numbers={weekNumbers}
  class:bx--date-picker__calendar--footer={hasLine}
  role="group"
  aria-label={labelText}
  {...$$restProps}
>
  <div class:bx--date-picker__month-nav={true}>
    <button
      type="button"
      class:bx--date-picker__nav-button={true}
      class:bx--date-picker__nav-button--previous={true}
      class:bx--date-picker__nav-button--disabled={!canGoBack}
      aria-label={previousLabelText}
      aria-disabled={canGoBack ? undefined : "true"}
      on:click={() => canGoBack && showMonth(-1)}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <polygon points="5,8 10,3 10.7,3.7 6.4,8 10.7,12.3 10,13" />
      </svg>
    </button>
    <div class:bx--date-picker__month={true}>
      <div class:bx--date-picker__heading={true}>
        <span class:bx--date-picker__month-label={true}>{heading}</span>
      </div>
    </div>
    <button
      type="button"
      class:bx--date-picker__nav-button={true}
      class:bx--date-picker__nav-button--next={true}
      class:bx--date-picker__nav-button--disabled={!canGoForward}
      aria-label={nextLabelText}
      aria-disabled={canGoForward ? undefined : "true"}
      on:click={() => canGoForward && showMonth(1)}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <polygon points="11,8 6,13 5.3,12.3 9.6,8 5.3,3.7 6,3" />
      </svg>
    </button>
  </div>
  <div class:bx--date-picker__body={true}>
    {#if weekNumbers}
      <div class:bx--date-picker__week-numbers={true} aria-hidden="true">
        <span class:bx--date-picker__weekday={true}>
          {l10n.weekAbbreviation ?? "Wk"}
        </span>
        <div class:bx--date-picker__week-number-list={true}>
          <!-- eslint-disable-next-line svelte/no-index-key -- calendar weeks are fixed per month -->
          {#each weeks as week, w (w)}
            <span class:bx--date-picker__week-number={true}>
              {isoWeek(week[6])}
            </span>
          {/each}
        </div>
      </div>
    {/if}
    <div class:bx--date-picker__main={true}>
      <div class:bx--date-picker__weekdays={true} aria-hidden="true">
        <div class:bx--date-picker__weekday-row={true}>
          <!-- eslint-disable-next-line svelte/no-index-key -- weekday labels are fixed order -->
          {#each weekdayLabels as label, i (i)}
            <span class:bx--date-picker__weekday={true}>{label}</span>
          {/each}
        </div>
      </div>
      <div class:bx--date-picker__days={true}>
        <!-- Rows and cells are keyed by position, so a month change
             updates the same 42 nodes instead of replacing them. Focus is
             on the cells, which the grid's keydown moves between. -->
        <!-- svelte-ignore a11y-interactive-supports-focus -->
        <div
          bind:this={grid}
          class:bx--date-picker__month-days={true}
          role="grid"
          aria-label={heading}
          on:keydown={onKeydown}
          on:mouseover={(event) => (hoveredKey = dayOf(event) ?? hoveredKey)}
          on:mouseleave={() => (hoveredKey = undefined)}
          on:focusin={(event) => {
            focusedKey = dayOf(event);
            hoveredKey = undefined;
          }}
          on:focusout={() => (focusedKey = undefined)}
        >
          <!-- eslint-disable-next-line svelte/no-index-key -- calendar weeks are fixed per month -->
          {#each rows as row, w (w)}
            <div class:bx--date-picker__week={true} role="row">
              <!-- eslint-disable-next-line svelte/no-index-key -- calendar cells are fixed per month -->
              {#each row as cell, d (d)}
                <!-- svelte-ignore a11y-click-events-have-key-events -->
                <span
                  role="gridcell"
                  class={cell.className}
                  class:bx--date-picker__day--note={cell.note !== undefined}
                  class:bx--date-picker__day--note-warning={cell.note?.kind ===
                    "warning"}
                  data-date={cell.key}
                  tabindex={cell.tabindex}
                  aria-selected={cell.selected ? "true" : undefined}
                  aria-disabled={cell.disabled ? "true" : undefined}
                  aria-current={cell.isToday ? "date" : undefined}
                  aria-label={cell.label}
                  on:click={() => select(cell.date)}
                >
                  <slot
                    name="day"
                    date={cell.date}
                    selected={cell.selected}
                    today={cell.isToday}
                    disabled={cell.disabled}
                    outside={cell.outside}>{cell.date.getDate()}</slot
                  >
                </span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>
  {#if hasLine}
    <!-- The day's own name has the same text. -->
    <div class:bx--date-picker__footer={true} aria-hidden="true">
      <div class:bx--date-picker__day-line={true}>
        <span
          class:bx--date-picker__day-line-text={true}
          class:bx--date-picker__day-line-text--legend={!lineText && hasLegend}
        >
          {lineText || (hasLegend ? noteLegendText : "")}
        </span>
      </div>
    </div>
  {/if}
  <span class:bx--assistive-text={true} aria-live="polite">{heading}</span>
</div>
