<script>
  /**
   * @template {MonthCalendarItem} [Item=MonthCalendarItem]
   */

  /**
   * @typedef {object} MonthCalendarItem
   * @property {string | number} id
   * @property {string | Date} start - A string without a time, such as `"2027-03-08"`, is a whole day. One with a time zone is shown in local time. A `Date` has a time, unless `allDay` is set.
   * @property {string | Date} [end] - The last day counts. An end at midnight belongs to the day before.
   * @property {string} text
   * @property {"red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray" | "cool-gray" | "warm-gray"} [color]
   * @property {boolean} [allDay] - Leaves out the times of `start` and `end`, so that a `Date` is a whole day.
   */

  /**
   * A month with entries: those of whole days as bars, those with a time as
   * lines. In a narrow place, each is a stripe, and the entries of the chosen
   * day stand below.
   * @event {{ month: string }} change - Dispatched when the reader goes to another month, not when you set `month`.
   * @event {{ item: Item; originalEvent: MouseEvent }} select
   * @slot {{}} actions - Buttons in the header, before those that change the month.
   * @restProps {section}
   */

  /**
   * Specify the entries. One with a time that ends on the same day is a line,
   * all others are bars.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * The day the calendar treats as today. Set it when rendering on the
   * server, so the server and the browser agree.
   * @type {Date | string}
   */
  export let today = new Date();

  /**
   * The month on show, such as `"2027-03"`. Defaults to the month of `today`.
   * @type {string}
   * @bindable writable
   */
  export let month = toIso(readTime(today).day).slice(0, 7);

  /**
   * The `id` of the selected entry.
   * @type {Item["id"] | null}
   * @bindable writable
   */
  export let selectedId = null;

  /**
   * The day whose entries are open in a popover, such as `"2027-03-17"`. In a
   * narrow place, it's the day whose entries stand below.
   * @type {string | null}
   * @bindable writable
   */
  export let openDay = null;

  /** Specify how many entries a day shows before "2 more" */
  export let maxItems = 3;

  /**
   * Return what a day is called, such as a holiday. `kind: "warning"` adds a
   * mark.
   * @type {undefined | ((date: Date) => string | { text: string; kind?: "warning" } | undefined)}
   */
  export let dayNote = undefined;

  /**
   * First day of the week, 0 (Sunday) to 6 (Saturday). Defaults to the
   * locale's.
   * @type {number | undefined}
   */
  export let firstDayOfWeek = undefined;

  /**
   * Specify the language tag for dates and times, such as `"de"`. English
   * when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the heading level of the month.
   * Defaults to the level of the current `Section`, or `2` outside one.
   * @type {2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Label of the previous month button */
  export let previousLabelText = "Previous month";

  /** Label of the next month button */
  export let nextLabelText = "Next month";

  /** Specify the text of the button that goes to today */
  export let todayText = "Today";

  /** Specify the text below the days for a day without entries */
  export let emptyDayText = "Nothing on this day";

  /**
   * Return the text for the entries a day has no room for.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let moreText = (count, locale) =>
    `${count.toLocaleString(locale)} more`;

  /**
   * Return the number of entries of a day, which screen readers read with it.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let countText = (count, locale) =>
    count === 1 ? "1 entry" : `${count.toLocaleString(locale)} entries`;

  /**
   * Obtain a reference to the HTML element.
   * @type {null | HTMLElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import { DAY_MS } from "../DatePicker/calendar-dates.js";
  import { toNote } from "../DatePicker/day-state.js";
  import { resolveWeekInfo } from "../DatePicker/week-info.js";
  import Popover from "../Popover/Popover.svelte";
  import BuiltinChevronLeft from "../icons/ChevronLeft.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import { focusQuietly } from "../utils/focus.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { inlineKey } from "../utils/inline-direction.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { getLayoutDirection } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import MonthCalendarEntries from "./MonthCalendarEntries.svelte";
  import {
    addMonths,
    DAY_MINUTES,
    layoutWeek,
    MINUTE_MS,
    readTime,
    toEntries,
    toIso,
    toLocalDate,
    weeksOf,
  } from "./month-layout.js";

  const localeContext = getLocaleContext();

  const MONTH = /^\d{4}-(0[1-9]|1[0-2])/;
  /** The day itself, and its "2 more". */
  const DAY_BUTTON = "[data-day], [data-day-more]";

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  const {
    ChevronLeft = BuiltinChevronLeft,
    ChevronRight = BuiltinChevronRight,
  } = getIconContext();

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  /** @type {null | HTMLDivElement} */
  let panel = null;
  /** @type {null | HTMLDivElement} */
  let below = null;

  /**
   * Whether the entries of the chosen day stand below. The styles decide it.
   * @type {boolean | undefined}
   */
  let narrow;

  /**
   * The day that was used last.
   * @type {string | null}
   */
  let active = null;
  $: if (openDay) active = openDay;

  $: level =
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2);

  $: todayIso = toIso(readTime(today).day);
  $: shownMonth = (MONTH.test(month) ? month : todayIso).slice(0, 7);
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: weeks = weeksOf(
    shownMonth,
    effectiveFirstDay ?? resolveWeekInfo(effectiveLocale).firstDay,
  );
  $: lanes = Math.max(1, Math.floor(maxItems) || 1);
  $: entries = toEntries(items);

  $: formats = {
    title: formatter(effectiveLocale, { month: "long", year: "numeric" }),
    day: formatter(effectiveLocale, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
    month: formatter(effectiveLocale, { month: "short" }),
    dates: formatter(effectiveLocale, { month: "short", day: "numeric" }),
    time: formatter(effectiveLocale, { timeStyle: "short" }),
    dateTimes: formatter(effectiveLocale, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    }),
  };
  $: title = formats.title.format(Date.parse(`${shownMonth}-01`));
  $: weekdays = weeks[0].map(({ day }) =>
    /** @type {const} */ (["short", "long", "narrow"]).map((weekday) =>
      formatter(effectiveLocale, { weekday }).format(day * DAY_MS),
    ),
  );

  $: rows = weeks.map((days) => {
    const week = layoutWeek(entries, days, lanes);
    return {
      parts: week.parts,
      days: days.map(({ day, iso, outside }, index) => {
        const name = formats.day.format(day * DAY_MS);
        const list = week.entries[index];
        const note = toNote(dayNote?.(toLocalDate(day)));
        return {
          iso,
          outside,
          name,
          note,
          entries: list,
          more: week.more[index],
          number: new Date(day * DAY_MS)
            .getUTCDate()
            .toLocaleString(effectiveLocale),
          // The first day of each part of another month says which.
          monthName:
            outside && (index === 0 || iso.endsWith("-01"))
              ? formats.month.format(day * DAY_MS)
              : "",
          label: [
            name,
            note?.text,
            list.length > 0 && countText(list.length, effectiveLocale),
          ]
            .filter(Boolean)
            .join(", "),
        };
      }),
    };
  });
  $: cells = rows.flatMap(({ days }) => days);
  $: chosen =
    cells.find(({ iso }) => iso === active) ??
    cells.find(({ iso, outside }) => iso === todayIso && !outside) ??
    cells.find(({ outside }) => !outside) ??
    cells[0];

  onMount(() => {
    if (!ref) return;
    updateNarrow();
    return observeResize(ref, updateNarrow);
  });

  function updateNarrow() {
    narrow = (below?.getClientRects().length ?? 0) > 0;
  }

  /**
   * @param {string} tag
   * @param {Intl.DateTimeFormatOptions} options
   */
  function formatter(tag, options) {
    return getDateTimeFormatter(tag, {
      ...options,
      calendar: "gregory",
      timeZone: "UTC",
    });
  }

  /**
   * @param {number} day
   * @param {number | null} minutes
   */
  function timeOf(day, minutes) {
    return (day * DAY_MINUTES + (minutes ?? 0)) * MINUTE_MS;
  }

  /**
   * @param {ReadonlyArray<import("./month-layout.js").MonthEntry<Item>>} entries
   * @param {typeof formats} formatters
   */
  function listEntries(entries, formatters) {
    return entries.map((entry) => ({
      item: entry.item,
      when: describeTime(entry, formatters),
    }));
  }

  /**
   * @param {import("./month-layout.js").MonthEntry<Item>} entry
   * @param {typeof formats} formatters
   */
  function describeTime(entry, formatters) {
    const { bar, firstDay, lastDay, startMinutes, endMinutes } = entry;
    const start = timeOf(firstDay, startMinutes);
    const end = timeOf(lastDay, endMinutes);
    if (bar) {
      if (firstDay === lastDay) return "";
      const format =
        startMinutes === null || endMinutes === null
          ? formatters.dates
          : formatters.dateTimes;
      return format.formatRange(start, end);
    }
    const from = formatters.time.format(start);
    return endMinutes === null || endMinutes === startMinutes
      ? from
      : `${from} – ${formatters.time.format(end)}`;
  }

  /** @param {string} iso */
  async function focusDay(iso) {
    active = iso;
    await tick();
    /** @type {HTMLElement | null | undefined} */ (
      ref?.querySelector(`[data-day="${iso}"]`)
    )?.focus();
  }

  /** @param {string} next */
  function showMonth(next) {
    openDay = null;
    if (next === shownMonth) return;
    month = next;
    dispatch("change", { month });
  }

  /** @param {number} step */
  function stepMonth(step) {
    active = null;
    showMonth(addMonths(shownMonth, step));
  }

  /** @param {string} iso */
  function goTo(iso) {
    showMonth(iso.slice(0, 7));
    return focusDay(iso);
  }

  /**
   * @param {string} iso
   * @param {MouseEvent} event
   */
  async function press(iso, { detail }) {
    active = iso;
    const count = cells.find((cell) => cell.iso === iso)?.entries.length;
    openDay = narrow || openDay === iso || !count ? null : iso;
    await tick();
    if (openDay) focusEntry(panel);
    // A tap leaves the focus on the day, and only a key goes on to the list.
    else if (narrow && detail === 0) focusEntry(below);
  }

  /** @param {HTMLElement | null} list */
  function focusEntry(list) {
    const entry = list?.querySelector("button");
    if (entry) focusQuietly(entry, { preventScroll: list === panel });
  }

  /** @param {{ detail: { item: Item; originalEvent: MouseEvent } }} event */
  function select({ detail }) {
    selectedId = detail.item.id;
    dispatch("select", detail);
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} index - The place in the grid
   */
  function onDayKeydown(event, index) {
    if (hasModifierKey(event)) return;
    const { day } = weeks[Math.floor(index / 7)][index % 7];
    /** @type {Record<string, () => string>} */
    const moves = {
      ArrowLeft: () => toIso(day - 1),
      ArrowRight: () => toIso(day + 1),
      ArrowUp: () => toIso(day - 7),
      ArrowDown: () => toIso(day + 7),
      Home: () => toIso(day - (index % 7)),
      End: () => toIso(day + 6 - (index % 7)),
    };
    const move = moves[inlineKey(event.key, $layoutDirection, ref)];
    if (!move) return;
    event.preventDefault();
    goTo(move());
  }

  /** @param {KeyboardEvent} event */
  function onEscape(event) {
    if (event.key !== "Escape" || !openDay || narrow) return;
    event.stopPropagation();
    focusDay(openDay);
    openDay = null;
  }

  /** @param {KeyboardEvent} event */
  function onPanelKeydown(event) {
    onEscape(event);
    if (event.key !== "Tab" || !openDay) return;
    const stops = [...(panel?.querySelectorAll(selectorTabbable) ?? [])];
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (event.target !== edge) return;
    // Going on, Tab moves from the day to what comes after it.
    if (event.shiftKey) event.preventDefault();
    /** @type {HTMLElement | null | undefined} */ (
      ref?.querySelector(`[data-day="${openDay}"]`)
    )?.focus();
    openDay = null;
  }

  /** @param {CustomEvent<{ target: HTMLElement }>} event */
  function onOutsideClick({ detail: { target } }) {
    // A day opens and closes its own entries.
    if (target.closest(DAY_BUTTON) && ref?.contains(target)) return;
    openDay = null;
  }
</script>

<section
  bind:this={ref}
  aria-label={title}
  {...$$restProps}
  class={["bx--month-calendar", $$restProps.class].filter(Boolean).join(" ")}
  style:--ccs-month-calendar-lanes={lanes}
  on:keydown={onEscape}
>
  <div class:bx--month-calendar__header={true}>
    <svelte:element
      this={`h${level}`}
      class:bx--month-calendar__title={true}
      aria-live="polite">{title}</svelte:element
    >
    <div class:bx--month-calendar__actions={true}>
      <slot name="actions" />
      {#if !todayIso.startsWith(shownMonth)}
        <Button kind="ghost" size="field" on:click={() => goTo(todayIso)}>
          {todayText}
        </Button>
      {/if}
      <Button
        kind="ghost"
        size="field"
        icon={ChevronLeft}
        iconDescription={previousLabelText}
        on:click={() => stepMonth(-1)}
      />
      <Button
        kind="ghost"
        size="field"
        icon={ChevronRight}
        iconDescription={nextLabelText}
        on:click={() => stepMonth(1)}
      />
    </div>
  </div>
  <div role="grid" aria-label={title} class:bx--month-calendar__grid={true}>
    <div role="row" class:bx--month-calendar__weekdays={true}>
      <!-- eslint-disable-next-line svelte/no-index-key -- a week has seven days -->
      {#each weekdays as [short, long, letter], index (index)}
        <span
          role="columnheader"
          aria-label={long}
          class:bx--month-calendar__weekday={true}
        >
          <span class:bx--month-calendar__wide={true}>{short}</span>
          <span class:bx--month-calendar__narrow={true}>{letter}</span>
        </span>
      {/each}
    </div>
    <!-- Weeks and days are keyed by position, so the focus stays on its
         place in the grid when the month changes. -->
    <!-- eslint-disable-next-line svelte/no-index-key -- see above -->
    {#each rows as { days, parts }, week (week)}
      <div role="row" class:bx--month-calendar__week={true}>
        <!-- eslint-disable-next-line svelte/no-index-key -- see above -->
        {#each days as day, index (index)}
          <div
            role="gridcell"
            class:bx--month-calendar__day={true}
            class:bx--month-calendar__day--outside={day.outside}
            class:bx--month-calendar__day--today={day.iso === todayIso}
            class:bx--month-calendar__day--chosen={day === chosen}
            style:grid-column={index + 1}
          >
            <button
              type="button"
              class:bx--month-calendar__date={true}
              data-day={day.iso}
              tabindex={day === chosen ? 0 : -1}
              aria-label={day.label}
              aria-current={day.iso === todayIso ? "date" : undefined}
              aria-haspopup={day.entries.length > 0 && !narrow
                ? "dialog"
                : undefined}
              aria-expanded={day.entries.length > 0 && !narrow
                ? openDay === day.iso
                : undefined}
              on:click={(event) => press(day.iso, event)}
              on:keydown={(event) => onDayKeydown(event, week * 7 + index)}
            >
              <span class:bx--month-calendar__number={true}>{day.number}</span>
              {#if day.monthName}
                <span class:bx--month-calendar__note={true}
                  >{day.monthName}</span
                >
              {/if}
              {#if day.note}
                {#if day.note.kind === "warning"}
                  <span class:bx--month-calendar__warning={true}></span>
                {/if}
                <bdi
                  use:titleWhenTruncated
                  class:bx--month-calendar__note={true}>{day.note.text}</bdi
                >
              {/if}
            </button>
            {#if openDay === day.iso && narrow === false && day.entries.length > 0}
              <span class:bx--month-calendar__anchor={true}>
                <Popover
                  open
                  portalPopover
                  align={index > 3 ? "bottom-end" : "bottom-start"}
                  on:click:outside={onOutsideClick}
                >
                  <div
                    bind:this={panel}
                    role="dialog"
                    aria-label={day.name}
                    tabindex="-1"
                    class:bx--month-calendar__panel={true}
                    on:keydown={onPanelKeydown}
                  >
                    <div class:bx--month-calendar__panel-title={true}>
                      {day.name}
                    </div>
                    <MonthCalendarEntries
                      label={day.name}
                      entries={listEntries(day.entries, formats)}
                      {selectedId}
                      on:select={select}
                    />
                  </div>
                </Popover>
              </span>
            {/if}
          </div>
        {/each}
        <!-- Screen readers and the keyboard reach these in the list of the
             day. -->
        {#each parts as { entry, from, to, before, after, lane } (entry.item.id)}
          <button
            type="button"
            tabindex="-1"
            aria-hidden="true"
            use:titleWhenTruncated={{ measure: ".bx--month-calendar__text" }}
            class="bx--month-calendar__item bx--month-calendar--{entry.item
              .color ?? 'gray'}"
            class:bx--month-calendar__item--bar={entry.bar}
            class:bx--month-calendar__item--before={before}
            class:bx--month-calendar__item--after={after}
            class:bx--month-calendar__item--selected={entry.item.id ===
              selectedId}
            style:grid-column="{from + 1} / {to + 2}"
            style:grid-row={lane + 2}
            on:click={(originalEvent) => {
              focusDay(days[from].iso);
              select({ detail: { item: entry.item, originalEvent } });
            }}
          >
            {#if !entry.bar}
              <span class:bx--month-calendar__mark={true}></span>
              <bdi class:bx--month-calendar__time={true}
                >{formats.time.format(
                  timeOf(entry.firstDay, entry.startMinutes),
                )}</bdi
              >
            {/if}
            <bdi class:bx--month-calendar__text={true}>{entry.item.text}</bdi>
          </button>
        {/each}
        <!-- eslint-disable-next-line svelte/no-index-key -- see above -->
        {#each days as { iso, more }, index (index)}
          {#if more > 0}
            <button
              type="button"
              tabindex="-1"
              aria-hidden="true"
              data-day-more={iso}
              class:bx--month-calendar__more={true}
              style:grid-column={index + 1}
              style:grid-row={lanes + 1}
              on:click={(event) => press(iso, event)}
            >
              <span class:bx--month-calendar__wide={true}
                ><bdi>{moreText(more, effectiveLocale)}</bdi></span
              >
              <span class:bx--month-calendar__narrow={true}
                ><bdi>+{more.toLocaleString(effectiveLocale)}</bdi></span
              >
            </button>
          {/if}
        {/each}
      </div>
    {/each}
  </div>
  <div bind:this={below} class:bx--month-calendar__below={true}>
    {#if narrow !== false}
      <div class:bx--month-calendar__below-title={true}>
        {chosen.name}
        {#if chosen.note}
          {#if chosen.note.kind === "warning"}
            <span class:bx--month-calendar__warning={true}></span>
          {/if}
          <bdi class:bx--month-calendar__time={true}>{chosen.note.text}</bdi>
        {/if}
      </div>
      {#if chosen.entries.length > 0}
        <MonthCalendarEntries
          label={chosen.name}
          entries={listEntries(chosen.entries, formats)}
          {selectedId}
          on:select={select}
        />
      {:else}
        <div class:bx--month-calendar__empty={true}>{emptyDayText}</div>
      {/if}
    {/if}
  </div>
</section>
