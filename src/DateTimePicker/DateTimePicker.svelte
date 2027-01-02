<script>
  /**
   * @slot {{}} labelChildren
   * @restProps {div}
   * @event {string} change The new `value`.
   */

  /**
   * Specify the date and the time on the clock, as `YYYY-MM-DDTHH:mm`, like
   * an `<input type="datetime-local">`. It's `""` until both are filled.
   * A text with a time zone shows an empty field.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify the start, for a field with the end. The times in the list say how
   * long they take, a time before the start's is on the next day, and `value`
   * moves along with it. In the same form as `value`.
   * @type {string | undefined}
   */
  export let after = undefined;

  /**
   * Specify the earliest date and time, in the same form as `value`.
   * @type {string | undefined}
   */
  export let min = undefined;

  /**
   * Specify the latest date and time, in the same form as `value`.
   * @type {string | undefined}
   */
  export let max = undefined;

  /** Specify the minutes between two times of the list. */
  export let step = 30;

  /**
   * Specify the size of the field.
   * @type {"xs" | "sm" | "md" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` when used inside one.
   */
  export let fluid = false;

  /** Set to `true` to disable the field. */
  export let disabled = false;

  /** Set to `true` to use the read-only variant. */
  export let readonly = false;

  /** Set to `true` to mark the field as required. */
  export let required = false;

  /** Set to `true` to indicate an invalid state. */
  export let invalid = false;

  /** Specify the invalid state text. */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state. */
  export let warn = false;

  /** Specify the warning state text. */
  export let warnText = "";

  /** Specify the helper text. It takes the place of the length. */
  export let helperText = "";

  /** Specify the label text. */
  export let labelText = "";

  /** Set to `true` to visually hide the label text. */
  export let hideLabel = false;

  /**
   * Specify the locale that says how the date and the time are written.
   * Defaults to the one of `setLocaleContext`, then to English.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the placeholder of the date. Defaults to the order in the locale,
   * such as "mm/dd/yyyy".
   * @type {string | undefined}
   */
  export let datePlaceholder = undefined;

  /** Specify the label of the date. */
  export let dateLabelText = "Date";

  /** Specify the label of the time. */
  export let timeLabelText = "Time";

  /**
   * Build the name of the date or the time for screen readers, out of
   * `labelText` and the label of that half.
   * @type {(label: string, half: string) => string}
   */
  export let halfLabelText = (label, half) =>
    label ? `${label}, ${half.toLowerCase()}` : half;

  /** Specify the error for a time without a date. */
  export let dateRequiredText = "Enter a date";

  /** Specify the error for a date without a time. */
  export let timeRequiredText = "Enter a time";

  /**
   * Specify the error for a text that isn't a date. Defaults to an example,
   * "Enter a date like 12/24/2026".
   * @type {string | undefined}
   */
  export let dateInvalidText = undefined;

  /**
   * Specify the error for a text that isn't a time. Defaults to an example,
   * "Enter a time like 9:30 AM".
   * @type {string | undefined}
   */
  export let timeInvalidText = undefined;

  /** Specify the error for a day the calendar doesn't have, like February 30. */
  export let noSuchDayText = "This day doesn't exist";

  /**
   * Build the error for a date and time that isn't from `min` to `max`. It
   * gets both in words.
   * @type {(range: { min: string | undefined; max: string | undefined }) => string}
   */
  export let rangeInvalidText = ({ min, max }) => {
    if (!max) return `Enter a date and time from ${min}`;
    if (!min) return `Enter a date and time until ${max}`;
    return `Enter a date and time from ${min} to ${max}`;
  };

  /**
   * Build the error for an end before `after`. It gets the start in words,
   * such as "December 12, 11:00 PM".
   * @type {(start: string) => string}
   */
  export let beforeStartText = (start) => `Ends before ${start}`;

  /**
   * Build the text for how long it takes from `after`. `locale` is the one of
   * this component or of `setLocaleContext`.
   * @type {(minutes: number, locale?: string) => string}
   */
  export let durationText = function durationText(minutes, locale) {
    const days = Math.floor(minutes / DAY);
    const hours = Math.floor((minutes % DAY) / 60);
    const rest = minutes % 60;
    return [
      days > 0 &&
        `${days.toLocaleString(locale)} ${days === 1 ? "day" : "days"}`,
      hours > 0 && `${hours} h`,
      (rest > 0 || minutes === 0) && `${rest} min`,
    ]
      .filter(Boolean)
      .join(" ");
  };

  /** Specify the label of the button that opens the list of times. */
  export let timesText = "Show times";

  /** Specify the text of the button that goes back to this month. */
  export let todayText = "Today";

  /** Specify the name of the calendar. */
  export let calendarLabelText = "Choose a date";

  /**
   * Specify the label of the button for the month before. Defaults to
   * "Previous month".
   * @type {string | undefined}
   */
  export let previousLabelText = undefined;

  /**
   * Specify the label of the button for the month after. Defaults to
   * "Next month".
   * @type {string | undefined}
   */
  export let nextLabelText = undefined;

  /**
   * Specify a name for the form. It sends `value`.
   * @type {string | undefined}
   */
  export let name = undefined;

  /** Set an id for the input of the date. */
  export let id = useId("date-time-picker");

  /**
   * Obtain a reference to the input of the date.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import {
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import { isCalendarEvent } from "../DatePicker/calendar-registry.js";
  import TimePicker from "../TimePicker/TimePicker.svelte";
  import { toMinutes, toValue } from "../TimePicker/time-text.js";
  import {
    DATE_TIME_CONTEXT_KEY,
    FORM_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { buildFieldIds } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { holdDuringPress } from "../utils/hold-during-press.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import {
    addDays,
    dateFormatOf,
    DAY,
    dayOfText,
    formatDay,
    fromStamp,
    inWords,
    placeholderOf,
    readDate,
    readDateTime,
    readValue,
    toDate,
    toStamp,
    withLatinDigits,
  } from "./date-time.js";

  /** @typedef {import("./date-time.js").DateTime} DateTime */

  const dispatch = createEventDispatcher();
  const formContext = getContext(FORM_CONTEXT_KEY);
  const localeContext = getLocaleContext();
  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  createIdScope(id);

  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLInputElement} */
  let timeRef = null;
  let inDisabledFieldset = false;
  let calendarOpen = false;
  /** Enter in the field of the date, which closes the calendar as a pick does. */
  let enteredDate = false;
  /** The focus has left the field with one half empty. */
  let left = false;
  let held = false;
  /** The typed day isn't in the calendar, like February 30. */
  let missingDay = false;
  /**
   * What each half has found wrong itself.
   * @type {{ date: string | undefined; time: string | undefined }}
   */
  let found = { date: undefined, time: undefined };
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let leaving;

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: timeLocale = withLatinDigits(effectiveLocale);
  $: start = readValue(after);
  $: earliest = readValue(min);
  $: latest = readValue(max);

  let own = value;
  /** The date has a text that isn't read yet. */
  let typing = false;
  let dateLocale = locale ?? $localeContext.locale ?? "en";
  let dateFormat = dateFormatOf(dateLocale);
  let day = readValue(value)?.day ?? "";
  let time = timeOf(readValue(value));
  let dateText = formatDay(day, dateFormat);
  /**
   * Who chose the day. The field takes back only a day it has moved itself.
   * @type {"app" | "user" | "field"}
   */
  let dayFrom = "app";
  let lastStart = readValue(after)?.stamp;

  $: followStart(start);
  $: if (value !== own) show(value);
  $: if (!typing) setDateLocale(effectiveLocale);

  /** @param {DateTime | undefined} dateTime */
  function timeOf(dateTime) {
    return dateTime ? toValue(dateTime.minutes) : "";
  }

  /** @param {string} next */
  function show(next) {
    const read = readValue(next);
    own = next;
    left = false;
    dayFrom = "app";
    lastStart = start?.stamp;
    time = timeOf(read);
    setDay(read?.day ?? "");
  }

  /** @param {string} next */
  function setDay(next) {
    day = next;
    dateText = formatDay(next, dateFormat);
  }

  /** @param {string} next */
  function setDateLocale(next) {
    if (next === dateLocale) return;
    dateLocale = next;
    dateFormat = dateFormatOf(next);
    // A text that isn't a date stays.
    if (day) dateText = formatDay(day, dateFormat);
  }

  /**
   * The end keeps its length when the start moves. When `value` changes with
   * it, both come from the app, which means what it says.
   * @param {DateTime | undefined} next
   */
  function followStart(next) {
    if (!next || next.stamp === lastStart) return;
    const previous = lastStart;
    lastStart = next.stamp;
    const end = readValue(own);
    if (previous === undefined || value !== own || !end) return;
    // An end before its start stays, so that the start can be corrected.
    if (end.stamp < previous) return;
    const moved = fromStamp(end.stamp + next.stamp - previous);
    time = moved.time;
    setDay(moved.day);
    value = own = `${moved.day}T${moved.time}`;
  }

  /** @returns {string} */
  function currentValue() {
    return day && time ? `${day}T${time}` : "";
  }

  function commit() {
    lastStart = start?.stamp;
    if (!hasOneHalf()) left = false;
    const next = currentValue();
    if (next === own) return;
    value = own = next;
    dispatch("change", next);
  }

  function hasOneHalf() {
    return (dateText === "") !== (time === "" && !found.time);
  }

  /** @param {CustomEvent<string | { dateStr: string | { from: string; to: string } }>} event */
  function handleDate({ detail }) {
    const text = typeof detail === "string" ? detail : detail.dateStr;
    dateText = String(text);
    day = dayOfText(text, dateFormat, dateLocale);
    dayFrom = "user";
    commit();
  }

  function handleTime() {
    const minutes = toMinutes(time);
    if (start && day && minutes !== undefined) {
      const next = addDays(start.day, 1);
      if (day === start.day && minutes <= start.minutes) moveDay(next);
      else if (day === next && minutes > start.minutes && isDayOfField()) {
        moveDay(start.day);
      }
    }
    commit();
  }

  /** @param {string} next */
  function moveDay(next) {
    setDay(next);
    dayFrom = "field";
  }

  function isDayOfField() {
    const end = readValue(own);
    return (
      dayFrom === "field" ||
      (dayFrom === "app" && !!start && !!end && end.stamp - start.stamp < DAY)
    );
  }

  $: textContext = {
    format: dateFormat,
    locale: dateLocale,
    after: start?.day,
  };

  /**
   * @param {string} text
   * @param {string} format
   */
  function parseDate(text, format) {
    return readDate(text, { ...textContext, format }).date;
  }

  /**
   * Put a date and a time that came as one text into both halves.
   * @param {{ day: string; time: string }} read
   */
  function takeBoth(read) {
    const input = /** @type {HTMLInputElement} */ (ref);
    // A deleted text isn't read yet, so the same time again changes nothing.
    if (time === read.time && timeRef) {
      timeRef.value = read.time;
      timeRef.dispatchEvent(new Event("input", { bubbles: true }));
      timeRef.dispatchEvent(new Event("change", { bubbles: true }));
    }
    time = read.time;
    input.value = formatDay(read.day, dateFormat);
    // `DatePicker` has no event for the day it has already.
    dayFrom = "user";
    tick().then(commit);
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    const text = event.clipboardData?.getData("text");
    const read = text && !readonly && readDateTime(text, textContext);
    if (!read || !ref) return;
    event.preventDefault();
    takeBoth(read);
    // `DatePicker` reads it as if it were typed.
    ref.dispatchEvent(new Event("input", { bubbles: true }));
    ref.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /**
   * Before `DatePicker` reads the text.
   * @param {Event} event
   */
  function handleTypedDate(event) {
    if (event.target !== ref || !ref || isCalendarEvent(event)) return;
    const read = readDateTime(ref.value, textContext);
    if (read) takeBoth(read);
    missingDay = !!readDate(ref.value, textContext).missing;
  }

  function finishTyping() {
    // The same day typed again gives no change, but it is the user's now.
    if (typing && day) dayFrom = "user";
    typing = false;
  }

  /** @param {KeyboardEvent} event */
  function handleDateKeydown(event) {
    if (event.key !== "Enter" || event.target !== ref) return;
    enteredDate = true;
    handleTypedDate(event);
    // The calendar closes at once, if it was open.
    tick().then(() => (enteredDate = false));
  }

  /** @param {CustomEvent<{ trigger?: string }>} event */
  function handleClose({ detail }) {
    const picked = detail.trigger === "select" && !enteredDate;
    if (picked && day && !time && !found.time) {
      tick().then(() => {
        if (document.activeElement === ref) timeRef?.focus();
      });
    }
    noticeLeaving();
  }

  function noticeLeaving() {
    clearTimeout(leaving);
    // The focus is at its next place a task later.
    leaving = setTimeout(() => {
      if (!rootRef || calendarOpen) return;
      if (rootRef.contains(document.activeElement)) return;
      left = hasOneHalf();
    });
  }

  function handleFormReset() {
    tick().then(() => {
      day = dayOfText(ref?.value, dateFormat, dateLocale);
      dayFrom = "app";
      left = false;
      value = own = currentValue();
    });
  }

  onMount(() => () => clearTimeout(leaving));

  /**
   * @param {DateTime} limit
   * @param {1 | -1} side Before it, or after it.
   */
  function isBeyond(limit, side) {
    if (day !== limit.day) return day < limit.day === side > 0;
    const minutes = toMinutes(time);
    return minutes !== undefined && (limit.minutes - minutes) * side > 0;
  }

  /**
   * @param {unknown[]} _changes
   * @returns {{ half?: "date" | "time"; text: string } | undefined}
   */
  function findProblem(..._changes) {
    if (!day) return undefined;
    /** @param {DateTime | undefined} limit */
    const words = (limit) => limit && inWords(limit, effectiveLocale, day);
    const startCounts = start && !(earliest && earliest.stamp > start.stamp);
    if (start && startCounts && isBeyond(start, 1)) {
      return {
        text: beforeStartText(/** @type {string} */ (words(start))),
      };
    }
    const limit =
      earliest && isBeyond(earliest, 1)
        ? earliest
        : latest && isBeyond(latest, -1)
          ? latest
          : undefined;
    return (
      limit && {
        half: day === limit.day ? "time" : "date",
        text: rangeInvalidText({ min: words(earliest), max: words(latest) }),
      }
    );
  }

  /**
   * The times the list begins and ends with. Beside the start, it goes on over
   * midnight for a day.
   * @param {unknown[]} _changes
   */
  function findTimes(..._changes) {
    if (start && nearStart) {
      const from = timeOf(start);
      const isLimit = (/** @type {DateTime | undefined} */ limit) =>
        !!limit && limit.stamp > start.stamp && limit.stamp < start.stamp + DAY;
      const hasMin = isLimit(earliest);
      const hasMax = isLimit(latest);
      if (!hasMin && !hasMax) return { after: from };
      return {
        after: from,
        min: hasMin ? timeOf(earliest) : from,
        max: hasMax ? timeOf(latest) : from,
      };
    }
    return {
      after: undefined,
      min: earliest && day === earliest.day ? timeOf(earliest) : undefined,
      max: latest && day === latest.day ? timeOf(latest) : undefined,
    };
  }

  /** @param {unknown[]} _changes */
  function isNearStart(..._changes) {
    if (!start || !day) return false;
    return (
      day === start.day || (day === addDays(start.day, 1) && isDayOfField())
    );
  }

  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: { class: rootClass, style: rootStyle, form, ...rootProps },
  } = splitAriaNaming($$restProps));

  $: isFluid = fluid || !!formContext?.isFluid;
  $: effectiveDisabled = disabled || inDisabledFieldset;
  $: nearStart = isNearStart(start, day, dayFrom, own);
  $: times = findTimes(start, earliest, latest, day, nearStart);
  $: minDay = [start?.day ?? "", earliest?.day ?? ""].sort()[1];

  $: problem = findProblem(
    day,
    time,
    start,
    earliest,
    latest,
    effectiveLocale,
    beforeStartText,
    rangeInvalidText,
  );
  $: dateError =
    found.date ??
    (left && !dateText
      ? dateRequiredText
      : problem?.half === "date"
        ? problem.text
        : undefined);
  $: timeError =
    found.time ??
    (left && !time
      ? timeRequiredText
      : problem?.half === "time"
        ? problem.text
        : undefined);
  $: bothWrong =
    invalid ||
    (!!problem && !problem.half) ||
    (dateError !== undefined && timeError !== undefined);
  $: editable = !effectiveDisabled && !readonly;
  $: showInvalid =
    editable &&
    (bothWrong || dateError !== undefined || timeError !== undefined);
  $: showWarn = editable && warn && !showInvalid;
  $: errorText = invalid
    ? invalidText
    : ((problem && !problem.half ? problem.text : undefined) ??
      dateError ??
      timeError ??
      "");

  /** @param {(minutes: number, locale?: string) => string} text */
  const lengthIn = (text) => {
    const end = readValue(own);
    return start && end && day && time && end.stamp >= start.stamp
      ? text(
          toStamp(day, 0) + Number(toMinutes(time)) - start.stamp,
          effectiveLocale,
        )
      : "";
  };
  /** @type {(minutes: number) => string} */
  let lengthOf;
  $: lengthOf = (minutes) => durationText(minutes, timeLocale);
  $: length = (start, day, time, own, effectiveLocale, lengthIn(durationText));

  /** @type {{ kind: "error" | "warn" | "help"; text: string }} */
  let message;
  $: nextMessage = showInvalid
    ? /** @type {const} */ ({ kind: "error", text: errorText })
    : showWarn
      ? /** @type {const} */ ({ kind: "warn", text: warnText })
      : /** @type {const} */ ({ kind: "help", text: helperText || length });
  $: if (!held) message = nextMessage;

  $: ({ errorId, warnId, helperId } = buildFieldIds(id));
  $: labelId = `label-${id}`;
  $: describedBy =
    !message.text || message.kind === "error"
      ? undefined
      : message.kind === "warn"
        ? warnId
        : isFluid
          ? undefined
          : helperId;

  $: hasLabel = !isFluid && (!!labelText || !!$$slots.labelChildren);
  $: dateProps = {
    id,
    form,
    size,
    labelText: isFluid ? labelText || dateLabelText : "",
    hideLabel,
    placeholder: datePlaceholder ?? placeholderOf(dateFormat),
    disabled: effectiveDisabled,
    readonly,
    required: required || time !== "",
    requiredInvalidText: dateRequiredText,
    patternInvalidText: missingDay ? noSuchDayText : dateInvalidText,
    "aria-label": halfLabelText(labelText, dateLabelText),
    "aria-describedby": describedBy,
  };

  /** @type {import("svelte/store").Writable<import("./date-time.js").DateTimeView>} */
  const view = writable({
    date: { invalid: false, warn: false, wrong: false },
    time: { invalid: false, warn: false, wrong: false },
    errorId: undefined,
    duration: "",
    blocked: "",
  });
  $: view.set({
    // The fluid field has one outline around both and the message.
    date: {
      invalid: showInvalid && !isFluid && !bothWrong && dateError !== undefined,
      warn: false,
      wrong: showInvalid && (bothWrong || dateError !== undefined),
    },
    time: {
      invalid:
        showInvalid && !isFluid && (bothWrong || timeError !== undefined),
      warn: showWarn && !isFluid,
      wrong: showInvalid && (bothWrong || timeError !== undefined),
    },
    errorId: message.kind === "error" && message.text ? errorId : undefined,
    duration: length,
    blocked: problem?.text ?? "",
  });

  setContext(DATE_TIME_CONTEXT_KEY, {
    view,
    /** @type {import("./date-time.js").DateTimeContext["report"]} */
    report: (half, error) => {
      if (found[half] !== error) found = { ...found, [half]: error };
    },
  });
</script>

<div
  bind:this={rootRef}
  use:fieldsetDisabled={(inside) => (inDisabledFieldset = inside)}
  use:holdDuringPress={(isHeld) => (held = isHeld)}
  {...rootProps}
  class:bx--form-item={true}
  class:bx--date-time-picker={true}
  class:bx--date-time-picker--fluid={isFluid}
  class:bx--date-time-picker--invalid={showInvalid && (isFluid || bothWrong)}
  class={rootClass ?? ""}
  style={rootStyle}
  on:focusout={noticeLeaving}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <input
    type="hidden"
    use:formReset={handleFormReset}
    {name}
    {value}
    {form}
    disabled={effectiveDisabled}
  />
  {#if hasLabel}
    <label
      for={id}
      id={labelId}
      class:bx--label={true}
      class:bx--label--disabled={effectiveDisabled}
      class:bx--visually-hidden={hideLabel}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  <div
    role="group"
    aria-label={ariaLabel ?? (isFluid && labelText ? labelText : undefined)}
    aria-labelledby={ariaLabelledBy ??
      (hasLabel && !ariaLabel ? labelId : undefined)}
    aria-describedby={ariaDescribedBy}
    class:bx--date-time-picker__field={true}
  >
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class:bx--date-time-picker__date={true}
      on:change|capture={handleTypedDate}
      on:keydown|capture={handleDateKeydown}
      on:input={(event) => (typing = !isCalendarEvent(event))}
      on:change={() => (typing = false)}
      on:focusout={finishTyping}
    >
      <DatePicker
        datePickerType="single"
        bind:value={dateText}
        bind:open={calendarOpen}
        {dateFormat}
        {parseDate}
        locale={dateLocale}
        minDate={toDate(minDay) ?? null}
        maxDate={latest ? (toDate(latest.day) ?? null) : null}
        keepOutOfRangeValue
        readBack="none"
        fullWidth
        fluid={isFluid}
        {todayText}
        {calendarLabelText}
        {previousLabelText}
        {nextLabelText}
        on:change={handleDate}
        on:close={handleClose}
      >
        <!-- A label slot that is always present would add an empty label. -->
        {#if isFluid && $$slots.labelChildren}
          <DatePickerInput {...dateProps} bind:ref on:paste={handlePaste}>
            <svelte:fragment slot="labelChildren">
              <slot name="labelChildren" />
            </svelte:fragment>
          </DatePickerInput>
        {:else}
          <DatePickerInput {...dateProps} bind:ref on:paste={handlePaste} />
        {/if}
      </DatePicker>
    </div>
    <div class:bx--date-time-picker__time={true}>
      <TimePicker
        parse
        id="{id}-time"
        bind:ref={timeRef}
        bind:value={time}
        {size}
        fluid={isFluid}
        labelText={isFluid
          ? timeLabelText
          : halfLabelText(labelText, timeLabelText)}
        hideLabel={hideLabel || !isFluid}
        locale={timeLocale}
        {step}
        after={times.after}
        min={times.min}
        max={times.max}
        durationText={lengthOf}
        disabled={effectiveDisabled}
        {readonly}
        required={required || dateText !== ""}
        requiredInvalidText={timeRequiredText}
        parseInvalidText={timeInvalidText}
        {timesText}
        {form}
        aria-label={halfLabelText(labelText, timeLabelText)}
        aria-describedby={describedBy}
        on:change={handleTime}
        on:paste={handlePaste}
      />
    </div>
    {#if isFluid && message.kind !== "help"}
      <div class:bx--date-time-picker__status={true}>
        <div
          id={message.kind === "error" ? errorId : warnId}
          role={message.kind === "error" && message.text ? "alert" : undefined}
          class:bx--form-requirement={true}
          class:bx--form-requirement--invalid={message.kind === "error"}
          class:bx--form-requirement--warn={message.kind === "warn"}
        >
          {message.text}
        </div>
        {#if message.kind === "error"}
          <WarningFilled class="bx--date-time-picker__icon" />
        {:else}
          <WarningAltFilled
            class="bx--date-time-picker__icon bx--date-time-picker__icon--warning"
          />
        {/if}
      </div>
    {/if}
  </div>
  {#if !isFluid && message.text}
    {#if message.kind === "help"}
      <div
        id={helperId}
        class:bx--form__helper-text={true}
        class:bx--form__helper-text--disabled={effectiveDisabled}
      >
        {message.text}
      </div>
    {:else}
      <div
        id={message.kind === "error" ? errorId : warnId}
        role={message.kind === "error" ? "alert" : undefined}
        class:bx--form-requirement={true}
        class:bx--form-requirement--invalid={message.kind === "error"}
        class:bx--form-requirement--warn={message.kind === "warn"}
        class:bx--date-time-picker__message={message.kind === "warn"}
      >
        {#if message.kind === "warn"}
          <WarningAltFilled
            class="bx--date-time-picker__icon bx--date-time-picker__icon--warning bx--date-time-picker__message-icon"
          />
        {/if}
        {message.text}
      </div>
    {/if}
  {/if}
</div>
