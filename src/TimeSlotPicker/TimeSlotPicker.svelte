<script>
  /**
   * Choose one of the free times of a day, in the time zone of the reader.
   * @restProps {div}
   * @slot {{ time: string | undefined }} actions - A button to go on, under the times. `time` is the chosen time as the list writes it.
   */

  /**
   * @event change
   * @type {object}
   * @property {Date | null} value - `null` when another day is picked, or when the time was just taken.
   * @property {Date | undefined} end - The end of the time, with `duration`.
   * @property {string} timeZone
   */

  /**
   * @event view - Dispatched when the picker is created, and when the calendar shows another month. Load the free times from `start` up to `end`. The range has a day more at each end, so it holds in every time zone.
   * @type {object}
   * @property {Date} start
   * @property {Date} end
   */

  /**
   * The start of each free time, in any order. They can be those of the last
   * `view`, or all there are.
   * @type {ReadonlyArray<Date>}
   */
  export let slots = [];

  /**
   * The start of the chosen time. It turns `null` when the reader picks another
   * day, and when the time is no longer in `slots`.
   * @type {Date | null}
   * @bindable writable
   */
  export let value = null;

  /**
   * The IANA time zone the times are shown in, such as `"Europe/Berlin"`.
   * Defaults to the reader's, which the server doesn't know: it renders the
   * times only with a time zone.
   * @type {string | undefined}
   * @bindable writable
   */
  export let timeZone = undefined;

  /**
   * The time zones to choose from. Defaults to every zone the browser knows.
   * With one, such as for a visit in person, the reader can't change it.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let timeZones = undefined;

  /**
   * How long the meeting is, in minutes. Screen readers read the end with each
   * time, and `change` has it.
   * @type {number | undefined}
   */
  export let duration = undefined;

  /** Mark the days with this many free times or fewer. `0` marks none. */
  export let fewSlots = 2;

  /** Set to `true` while the free times load */
  export let loading = false;

  /** Set to `true` to disable the days and the times */
  export let disabled = false;

  /**
   * The day the calendar treats as today. Defaults to today in `timeZone`.
   * Set it when rendering on the server, so the server and the browser agree.
   * @type {Date | undefined}
   */
  export let today = undefined;

  /**
   * The first day that can be picked. Defaults to today.
   * @type {Date | undefined}
   */
  export let minDate = undefined;

  /**
   * The last day that can be picked
   * @type {Date | undefined}
   */
  export let maxDate = undefined;

  /**
   * A language tag, for the calendar and the times. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * The clock of the times. Defaults to the locale's.
   * @type {"h12" | "h23" | undefined}
   */
  export let hourCycle = undefined;

  /**
   * First day of the week, 0 (Sunday) to 6 (Saturday). Defaults to the
   * locale's.
   * @type {number | undefined}
   */
  export let firstDayOfWeek = undefined;

  /**
   * Specify the heading level of the day, to fit the page outline. Inside a
   * `Section`, defaults to one level below the section's heading; otherwise
   * to 2.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the heading of the times before 12:00 */
  export let morningText = "Morning";

  /** Specify the heading of the times from 12:00 */
  export let afternoonText = "Afternoon";

  /** Specify the heading of the times from 17:00 */
  export let eveningText = "Evening";

  /** Specify what the mark of a day with few free times means */
  export let fewSlotsText = "Few times left";

  /**
   * Return the note of a day with few free times.
   * @type {(count: number) => string}
   */
  export let slotCountText = (count) =>
    `${count} free ${count === 1 ? "time" : "times"}`;

  /** Specify why a day without free times can't be picked */
  export let noSlotsText = "No free times";

  /**
   * Return the heading of a month without free times.
   * @type {(month: string) => string}
   */
  export let emptyMonthText = (month) => `No free times in ${month}`;

  /**
   * Return the text of the button that shows the month after an empty one.
   * @type {(month: string) => string}
   */
  export let showMonthText = (month) => `Show ${month}`;

  /**
   * Return the message for a chosen time that is no longer free.
   * @type {(time: string) => string}
   */
  export let takenText = (time) => `${time} was just taken`;

  /**
   * The line that says whose time the times are in, from the zone's city and
   * its offset on that day, such as "Berlin" and "UTC+1".
   * @type {(city: string, offset: string) => string}
   */
  export let timeZoneText = (city, offset) =>
    city === offset ? `Times in ${city}` : `Times in ${city}, ${offset}`;

  /** Specify the text of the button that changes the time zone */
  export let changeTimeZoneText = "Change";

  /** Specify the label of the time zone field */
  export let timeZoneLabelText = "Time zone";

  /**
   * Return the name of the list of times.
   * @type {(day: string) => string}
   */
  export let slotsLabelText = (day) => `Free times on ${day}`;

  /**
   * Return what screen readers read for a time, with `duration`. It has to
   * include `start`.
   * @type {(start: string, end: string) => string}
   */
  export let slotLabelText = (start, end) => `${start} to ${end}`;

  /** Specify the label of the calendar */
  export let calendarLabelText = "Choose a date";

  /** Specify the label of the previous month button */
  export let previousMonthText = "Previous month";

  /** Specify the label of the next month button */
  export let nextMonthText = "Next month";

  /** Set an id for the picker */
  export let id = useId("time-slot-picker");

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import DateCalendar from "../DatePicker/DateCalendar.svelte";
  import {
    compareDays,
    getCalendarLocale,
  } from "../DatePicker/calendar-dates.js";
  import InlineNotification from "../Notification/InlineNotification.svelte";
  import TimezonePicker from "../TimezonePicker/TimezonePicker.svelte";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import {
    formatUtcOffset,
    hostTimeZone,
    isTimeZone,
    normalizeTimeZone,
    offsetOf,
  } from "../utils/zoned-time.js";
  import {
    dayId,
    dayOf,
    groupByDay,
    groupByPart,
    isRepeated,
    shownRange,
  } from "./time-slots.js";

  const localeContext = getLocaleContext();

  /** Up to this many times stand without headings. */
  const SHORT_LIST = 6;
  const MINUTE_MS = 60_000;

  createIdScope(id);

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  let now = Date.now();
  let mounted = false;
  /** @type {string | undefined} */
  let browserZone;

  /** @type {null | HTMLElement} */
  let headingRef = null;
  /** @type {null | HTMLDivElement} */
  let listRef = null;
  /** @type {null | HTMLButtonElement} */
  let changeRef = null;
  /** @type {null | HTMLInputElement} */
  let zoneRef = null;
  let choosingZone = false;
  let zoneOpen = false;

  /** Any day of the month on show. */
  let month = openingDay(
    pickZone(timeZone ?? $localeContext.timeZone, timeZones, browserZone),
  );

  /**
   * The day the reader picked.
   * @type {Date | null}
   */
  let picked = null;

  /**
   * The day whose times are shown.
   * @type {Date | null}
   */
  let day = null;

  /**
   * The chosen time somebody else took.
   * @type {Date | null}
   */
  let taken = null;

  /** @type {Date[]} */
  let lastTimes = [];

  /** @type {{ start: Date; end: Date } | undefined} */
  let viewed;

  let seenSlots = slots;
  let seenLength = slots.length;
  let uncheckedSlots = false;

  let placed = {
    time: value ? +value : undefined,
    zone: pickZone(timeZone ?? $localeContext.timeZone, timeZones, browserZone),
  };

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveTimeZone = timeZone ?? $localeContext.timeZone;
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: zone = pickZone(effectiveTimeZone, timeZones, browserZone);
  $: zoneKnown =
    !!effectiveTimeZone || !!browserZone || timeZones?.length === 1;
  $: canChangeZone = timeZones?.length !== 1;
  // The app starts to load on the first `view`, which the server never sends.
  $: busy = loading || !zoneKnown || (!mounted && slots.length === 0);

  $: followValue(value, zone);
  $: followMonth(month);
  $: if (mounted) {
    showView(
      month,
      effectiveFirstDay ?? getCalendarLocale(effectiveLocale).firstDayOfWeek,
    );
  }
  $: checkValue(slots, loading, mounted);

  $: days = groupByDay(slots, zone);
  $: todayDate = today ?? dayOf(now, zone);
  $: firstDate = minDate ?? todayDate;
  $: timesOn = (/** @type {Date} */ date) =>
    isWithin(date, firstDate, maxDate) ? (days.get(dayId(date)) ?? []) : [];
  $: day = dayToShow(
    value,
    picked,
    taken,
    month,
    zone,
    zoneKnown,
    busy,
    timesOn,
  );
  $: waiting =
    busy && !(value !== null && day !== null && !isSameMonth(day, month));
  $: isEmptyMonth = !busy && day === null;
  $: times = timesToShow(day, value, zone, timesOn);

  $: isDateDisabled = (/** @type {Date} */ date) => {
    if (busy || disabled) return day === null || compareDays(date, day) !== 0;
    return timesOn(date).length === 0 && noSlotsText;
  };
  $: dayNote = (/** @type {Date} */ date) => {
    const count = busy ? 0 : timesOn(date).length;
    return count > 0 && count <= fewSlots ? slotCountText(count) : undefined;
  };

  $: writeTime = timeWriter(effectiveLocale, hourCycle, zone);
  $: nameOf = (/** @type {Date} */ time) =>
    duration === undefined
      ? undefined
      : slotLabelText(
          writeTime(time),
          writeTime(new Date(+time + duration * MINUTE_MS)),
        );
  $: dayText = day
    ? getDateTimeFormatter(effectiveLocale, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(day)
    : "";
  $: chosen = value ? +value : undefined;
  $: chosenText = value ? writeTime(value) : undefined;
  $: at = value ?? times[0] ?? new Date(now);
  $: city = zone.slice(zone.lastIndexOf("/") + 1).replace(/_/g, " ");
  $: offset = formatUtcOffset(offsetOf(at, zone));
  $: tabStop = +(times.find((time) => +time === chosen) ?? times[0] ?? 0);
  $: hasLongTimes = times.some((time) => isRepeated(time, zone));
  $: partTexts = {
    morning: morningText,
    afternoon: afternoonText,
    evening: eveningText,
  };
  $: groups =
    times.length > SHORT_LIST
      ? groupByPart(times, zone).map((part) => ({
          ...part,
          text: partTexts[part.id],
        }))
      : [{ id: "all", times, text: "" }];

  $: writeMonth = (/** @type {Date} */ date) =>
    getDateTimeFormatter(effectiveLocale, { month: "long" }).format(date);
  $: nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  $: hasNextMonth = !maxDate || compareDays(nextMonth, maxDate) <= 0;

  $: level =
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2);
  $: headingTag = `h${level}`;
  $: partTag = `h${Math.min(level + 1, 6)}`;

  onMount(() => {
    now = Date.now();
    browserZone = hostTimeZone();
    if (!value)
      month = openingDay(pickZone(effectiveTimeZone, timeZones, browserZone));
    mounted = true;
  });

  /**
   * @param {string | undefined} wanted
   * @param {ReadonlyArray<string> | undefined} allowed
   * @param {string | undefined} detected
   */
  function pickZone(wanted, allowed, detected) {
    const own = detected && normalizeTimeZone(detected);
    const next =
      wanted ||
      (allowed
        ? (allowed.find((name) => normalizeTimeZone(name) === own) ??
          allowed[0])
        : detected);
    return isTimeZone(next) ? next : "UTC";
  }

  /**
   * The day of the value, else the first with a free time, else the first
   * that can be picked.
   * @param {string} inZone
   */
  function openingDay(inZone) {
    if (value) return dayOf(value, inZone);
    const first = minDate ?? today ?? dayOf(now, inZone);
    const free = [...slots]
      .sort((a, b) => +a - +b)
      .map((slot) => dayOf(slot, inZone))
      .find((date) => isWithin(date, first, maxDate));
    return free ?? first;
  }

  /**
   * @param {Date} date
   * @param {Date} first
   * @param {Date | undefined} last
   */
  function isWithin(date, first, last) {
    return (
      compareDays(date, first) >= 0 && (!last || compareDays(date, last) <= 0)
    );
  }

  /**
   * @param {Date} a
   * @param {Date} b
   */
  function isSameMonth(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  }

  /**
   * @param {Date | null} next
   * @param {string} inZone
   */
  function followValue(next, inZone) {
    const time = next ? +next : undefined;
    const last = placed;
    if (time === last.time && (time === undefined || inZone === last.zone)) {
      return;
    }
    placed = { time, zone: inZone };
    if (time !== undefined) {
      month = dayOf(time, inZone);
      picked = null;
      taken = null;
    } else if (last.time !== undefined) {
      picked ??= dayOf(last.time, inZone);
    }
  }

  /** @param {Date} next */
  function followMonth(next) {
    if (picked && !isSameMonth(picked, next)) {
      picked = null;
      taken = null;
    }
  }

  /**
   * @param {Date} shownMonth
   * @param {number} weekStart
   */
  function showView(shownMonth, weekStart) {
    const next = shownRange(shownMonth, weekStart);
    if (viewed && +viewed.start === +next.start && +viewed.end === +next.end) {
      return;
    }
    viewed = next;
    // Not during the update: in Svelte 5, a `loading` the app sets in its
    // handler would not come back in.
    tick().then(() => dispatch("view", { ...next }));
  }

  /**
   * A chosen time that is gone from `slots` was taken, unless they are those
   * of other days or still load.
   * @param {ReadonlyArray<Date>} next
   * @param {boolean} isLoading
   * @param {boolean} isMounted
   */
  function checkValue(next, isLoading, isMounted) {
    if (next !== seenSlots || next.length !== seenLength) {
      seenSlots = next;
      seenLength = next.length;
      uncheckedSlots = true;
    }
    if (isLoading) uncheckedSlots = true;
    if (isLoading || !isMounted || !uncheckedSlots) return;
    uncheckedSlots = false;
    if (!value || !viewed || value < viewed.start || value >= viewed.end) {
      return;
    }
    const time = +value;
    if (next.some((slot) => +slot === time)) return;
    const hadFocus = listRef?.contains(document.activeElement);
    picked = dayOf(time, zone);
    taken = value;
    placed = { time: undefined, zone };
    setValue(null);
    if (hadFocus) tick().then(focusTimes);
  }

  /** @param {Date | null} next */
  function setValue(next) {
    value = next;
    dispatch("change", {
      value: next,
      end:
        next && duration !== undefined
          ? new Date(+next + duration * MINUTE_MS)
          : undefined,
      timeZone: zone,
    });
  }

  /**
   * @param {Date | null} chosenTime
   * @param {Date | null} pickedDay
   * @param {Date | null} takenTime
   * @param {Date} shownMonth
   * @param {string} inZone
   * @param {boolean} isZoneKnown
   * @param {boolean} isBusy
   * @param {(date: Date) => Date[]} freeOn
   * @returns {Date | null}
   */
  function dayToShow(
    chosenTime,
    pickedDay,
    takenTime,
    shownMonth,
    inZone,
    isZoneKnown,
    isBusy,
    freeOn,
  ) {
    if (!isZoneKnown) return null;
    if (chosenTime) return dayOf(chosenTime, inZone);
    if (pickedDay && (isBusy || takenTime || freeOn(pickedDay).length > 0)) {
      return pickedDay;
    }
    if (isBusy) return day && isSameMonth(day, shownMonth) ? day : null;
    const year = shownMonth.getFullYear();
    const index = shownMonth.getMonth();
    const count = new Date(year, index + 1, 0).getDate();
    for (let i = 1; i <= count; i++) {
      const date = new Date(year, index, i);
      if (freeOn(date).length > 0) return date;
    }
    return null;
  }

  /**
   * While the calendar shows another month, `slots` may not have the day of
   * the chosen time any more.
   * @param {Date | null} date
   * @param {Date | null} chosenTime
   * @param {string} inZone
   * @param {(date: Date) => Date[]} freeOn
   */
  function timesToShow(date, chosenTime, inZone, freeOn) {
    const next = date ? freeOn(date) : [];
    if (next.length > 0 || !chosenTime || !date) {
      lastTimes = next;
      return next;
    }
    return lastTimes.filter(
      (time) => compareDays(dayOf(time, inZone), date) === 0,
    );
  }

  /**
   * @param {string} language
   * @param {"h12" | "h23" | undefined} clock
   * @param {string} inZone
   */
  function timeWriter(language, clock, inZone) {
    /** @type {Intl.DateTimeFormatOptions} */
    const options = {
      hour: "numeric",
      minute: "2-digit",
      hourCycle: clock,
      timeZone: inZone,
    };
    const short = getDateTimeFormatter(language, options);
    const long = getDateTimeFormatter(language, {
      ...options,
      timeZoneName: "short",
    });
    /** @param {Date} time */
    const write = (time) =>
      (isRepeated(time, inZone) ? long : short).format(time);
    return write;
  }

  /** @param {Date} time */
  function choose(time) {
    taken = null;
    if (+time !== chosen) setValue(time);
  }

  /** @param {CustomEvent<{ value: Date }>} event */
  function pickDay({ detail }) {
    picked = detail.value;
    if (value && compareDays(dayOf(value, zone), detail.value) === 0) return;
    taken = null;
    if (value) setValue(null);
  }

  async function showNextMonth() {
    month = nextMonth;
    await tick();
    if (document.activeElement === document.body) headingRef?.focus();
  }

  function focusedTime() {
    return Number(document.activeElement?.getAttribute("data-time"));
  }

  /**
   * @param {number} index
   * @param {KeyboardEvent} event
   */
  function moveTo(index, event) {
    if (hasModifierKey(event)) return;
    event.preventDefault();
    choose(times[index]);
    /** @type {HTMLElement | null | undefined} */ (
      listRef?.querySelector(`[data-time="${+times[index]}"]`)
    )?.focus();
  }

  function focusTimes() {
    const target = listRef?.querySelector('[tabindex="0"]') ?? headingRef;
    /** @type {HTMLElement | null} */ (target)?.focus();
  }

  async function chooseZone() {
    choosingZone = true;
    await tick();
    zoneRef?.focus();
    zoneOpen = true;
  }

  /** @param {CustomEvent<{ value: string }>} event */
  function changeZone({ detail }) {
    // Escape clears the field, but the times are always in some zone.
    if (detail.value) timeZone = detail.value;
  }

  /** @param {CustomEvent<{ trigger: string }>} event */
  async function closeZone({ detail }) {
    // The field sends the choice after it has closed.
    if (detail.trigger === "select") await tick();
    choosingZone = false;
    zoneOpen = false;
    await tick();
    if (detail.trigger !== "outside-click") changeRef?.focus();
  }
</script>

<div {...$$restProps} {id} class:bx--time-slot-picker={true}>
  <div class:bx--time-slot-picker__layout={true}>
    <DateCalendar
      labelText={calendarLabelText}
      previousLabelText={previousMonthText}
      nextLabelText={nextMonthText}
      value={day}
      bind:month
      today={todayDate}
      minDate={firstDate}
      {maxDate}
      {isDateDisabled}
      {dayNote}
      noteLegendText={fewSlotsText}
      locale={effectiveLocale}
      firstDayOfWeek={effectiveFirstDay}
      on:change={pickDay}
    />
    <div
      class:bx--time-slot-picker__day={true}
      aria-busy={waiting ? "true" : undefined}
    >
      <svelte:element
        this={headingTag}
        bind:this={headingRef}
        class:bx--time-slot-picker__heading={true}
        tabindex="-1"
        aria-hidden={day || isEmptyMonth ? undefined : "true"}
      >
        {#if isEmptyMonth}
          {emptyMonthText(writeMonth(month))}
        {:else if day}
          {dayText}
        {:else}
          <span
            class:bx--skeleton__text={true}
            class:bx--time-slot-picker__heading-skeleton={true}
          ></span>
        {/if}
      </svelte:element>
      {#if isEmptyMonth}
        {#if hasNextMonth}
          <div class:bx--time-slot-picker__next={true}>
            <Button kind="tertiary" size="field" on:click={showNextMonth}>
              {showMonthText(writeMonth(nextMonth))}
            </Button>
          </div>
        {/if}
      {:else}
        {#if choosingZone}
          <div class:bx--time-slot-picker__zone-field={true}>
            <TimezonePicker
              id="{id}-zone"
              labelText={timeZoneLabelText}
              hideLabel
              showOffset
              placeholder={city === offset ? city : `${city}, ${offset}`}
              locale={effectiveLocale}
              values={timeZones}
              value={zone}
              date={at}
              bind:open={zoneOpen}
              bind:ref={zoneRef}
              on:change={changeZone}
              on:close={closeZone}
            />
          </div>
        {:else}
          <p class:bx--time-slot-picker__zone={true}>
            {#if zoneKnown}
              <span id="{id}-zone-text">{timeZoneText(city, offset)}</span>
              {#if canChangeZone}
                <button
                  bind:this={changeRef}
                  type="button"
                  class:bx--time-slot-picker__change={true}
                  aria-describedby="{id}-zone-text"
                  {disabled}
                  on:click={chooseZone}>{changeTimeZoneText}</button
                >
              {/if}
            {/if}
          </p>
        {/if}
        {#if taken}
          <InlineNotification
            class="bx--time-slot-picker__taken"
            kind="warning"
            lowContrast
            hideCloseButton
            fullWidth
            title={takenText(writeTime(taken))}
          />
        {/if}
        {#if waiting}
          <div
            class:bx--time-slot-picker__times={true}
            class:bx--time-slot-picker__times--alone={true}
          >
            <!-- eslint-disable-next-line svelte/no-index-key -- the blocks are all alike -->
            {#each { length: SHORT_LIST } as _, i (i)}
              <span
                class:bx--skeleton__placeholder={true}
                class:bx--time-slot-picker__time-skeleton={true}
              ></span>
            {/each}
          </div>
        {:else if times.length === 0}
          <p class:bx--time-slot-picker__none={true}>{noSlotsText}</p>
        {:else}
          <div
            bind:this={listRef}
            role="radiogroup"
            aria-label={slotsLabelText(dayText)}
            aria-disabled={disabled ? "true" : undefined}
            use:rovingFocus={{
              selector: "[role=radio]",
              orientation: "both",
              focusOnMove: false,
              rtl: () =>
                resolveLayoutDirection($layoutDirection, listRef) === "rtl",
              getActiveIndex: () =>
                times.findIndex((time) => +time === focusedTime()),
              onMove: moveTo,
            }}
          >
            {#each groups as group (group.id)}
              {#if group.text}
                <svelte:element
                  this={partTag}
                  class:bx--time-slot-picker__part={true}
                >
                  {group.text}
                </svelte:element>
              {/if}
              <div
                class:bx--time-slot-picker__times={true}
                class:bx--time-slot-picker__times--alone={!group.text}
                class:bx--time-slot-picker__times--long={hasLongTimes}
              >
                {#each group.times as time (+time)}
                  <button
                    type="button"
                    role="radio"
                    class:bx--time-slot-picker__time={true}
                    aria-checked={+time === chosen}
                    aria-label={nameOf(time)}
                    tabindex={+time === tabStop ? 0 : -1}
                    data-time={+time}
                    {disabled}
                    on:click={() => choose(time)}
                    ><bdi>{writeTime(time)}</bdi></button
                  >
                {/each}
              </div>
            {/each}
          </div>
        {/if}
        {#if $$slots.actions}
          <div class:bx--time-slot-picker__actions={true}>
            <slot name="actions" time={chosenText} />
          </div>
        {/if}
      {/if}
    </div>
  </div>
</div>
