<script>
  /**
   * @event {{ value: string; rule: import("../utils/recurrence.js").RecurrenceRule | null; disabledAction: "skip" | "next" }} change
   * @restProps {div}
   */

  /**
   * Specify the repeat rule as an RFC 5545 `RRULE` value, such as
   * `FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH`, without the `RRULE:` prefix.
   * An empty string is an event that does not repeat. A rule outside what
   * `parseRRule` supports is kept as given until the user chooses another.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /**
   * The rule as an object, or `null` when the event does not repeat or the
   * rule is not supported.
   * @type {import("../utils/recurrence.js").RecurrenceRule | null}
   * @bindable readonly
   */
  export let rule = null;

  /**
   * Specify the start of the event. The usual rules are made from it, such as
   * "Every week on Tuesday", and follow it when it changes. It is the first
   * possible date. Without one, only the rules that don't need it are offered
   * and no dates are listed.
   * @type {Date | undefined}
   */
  export let startDate = undefined;

  /**
   * Specify the BCP 47 locale of weekday, month and date names, the number
   * format and the lists in the summary. The sentence shapes are English;
   * see `text` and `summaryText`. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the first day of the week, from `0` (Sunday) to `6`. Defaults to
   * the locale's own.
   * @type {0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let firstDayOfWeek = undefined;

  /**
   * Specify the frequencies to offer.
   * @type {ReadonlyArray<"DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY">}
   */
  export let frequencies = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];

  /**
   * Specify how many dates to list under the summary. `0` hides the list.
   */
  export let previewCount = 5;

  /**
   * Say why a date can't be used, such as "Year-end freeze". The date is gray
   * in the list with the reason, and a field asks what to do with such dates.
   * @type {undefined | ((date: Date) => string | null | undefined)}
   */
  export let disabledReason = undefined;

  /**
   * Specify what happens to dates that can't be used: `"skip"` leaves them
   * out, `"next"` moves each one to the next free day. An `RRULE` has no
   * place for this, so store it next to `value`.
   * @type {"skip" | "next"}
   * @bindable writable
   */
  export let disabledAction = "skip";

  /**
   * A note for a date in the list, such as "Payroll runs from 2 to 5 AM", with
   * an icon for `kind: "warning"`.
   * @type {undefined | ((date: Date) => string | { text: string; kind?: "warning" } | undefined)}
   */
  export let dayNote = undefined;

  /**
   * Specify the date format of the end date field.
   * @type {string}
   */
  export let dateFormat = "m/d/Y";

  /**
   * Override any of the picker's strings, such as the labels and the monthly
   * patterns. Unset keys keep their English default.
   * @type {Partial<import("./recurrence-text.js").RecurrencePickerText>}
   */
  export let text = {};

  /**
   * Override the sentence for a rule, in the list of usual rules and above
   * the dates. Defaults to English, such as "Every 2 weeks on Tuesday and
   * Thursday, until Dec 31, 2026". `context` carries `locale`, `startDate`
   * and `format`, whose helpers write names, dates and lists in the locale.
   * @type {(rule: import("../utils/recurrence.js").RecurrenceRule, context: import("./recurrence-text.js").RecurrenceSummaryContext) => string}
   */
  export let summaryText = defaultSummary;

  /** Specify the label of the group */
  export let labelText = "Repeat";

  /**
   * Set to `false` to show the group label. The first field has its own
   * label, so the group label is hidden visually by default and still names
   * the group for screen readers.
   */
  export let hideLabel = true;

  /** Set to `true` to disable the controls */
  export let disabled = false;

  /** Set an id for the picker */
  export let id = useId("recurrence-picker");

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import { resolveWeekInfo } from "../DatePicker/week-info.js";
  import Layer from "../Layer/Layer.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import Select from "../Select/Select.svelte";
  import SelectItem from "../Select/SelectItem.svelte";
  import ToggleButton from "../ToggleButtonGroup/ToggleButton.svelte";
  import ToggleButtonGroup from "../ToggleButtonGroup/ToggleButtonGroup.svelte";
  import BuiltinCloseOutline from "../icons/CloseOutline.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import {
    calendarDayOf,
    formatRRule,
    monthlyChoices,
    occurrenceDays,
    parseRRule,
    plannedDays,
    WEEKDAYS,
  } from "../utils/recurrence.js";
  import {
    createFormat,
    DEFAULT_TEXT,
    defaultSummary,
  } from "./recurrence-text.js";

  const localeContext = getLocaleContext();

  /**
   * @typedef {import("../utils/recurrence.js").RecurrenceRule} RecurrenceRule
   * @typedef {import("../utils/recurrence.js").RecurrenceFrequency} RecurrenceFrequency
   * @typedef {import("../utils/recurrence.js").CalendarDay} CalendarDay
   * @typedef {{ id: string; rule: RecurrenceRule }} UsualRule
   */

  const {
    CloseOutline = BuiltinCloseOutline,
    WarningAltFilled = BuiltinWarningAltFilled,
  } = getIconContext();

  createIdScope(id);

  const FALLBACK_START = new Date(2000, 0, 1);
  const UNITS = /** @type {const} */ ({
    DAILY: "day",
    WEEKLY: "week",
    MONTHLY: "month",
    YEARLY: "year",
  });
  /** @type {readonly import("../utils/recurrence.js").Weekday[]} */
  const WORKWEEK = ["MO", "TU", "WE", "TH", "FR"];

  const dispatch = createEventDispatcher();

  /**
   * The option that is on: "" for none, the id of a usual rule, "custom", or
   * "unsupported".
   */
  let choice = "";
  /** @type {RecurrenceFrequency} */
  let freq = "WEEKLY";
  let interval = /** @type {number | null} */ (1);
  /** @type {number[]} */
  let weekdays = [];
  let monthly = "day";
  /** The monthly pattern of a rule none of the start date's patterns match. */
  let monthlyOther = /** @type {Partial<RecurrenceRule> | null} */ (null);
  /** What a yearly rule says besides its interval. It has no field here. */
  let yearlyOther = /** @type {Partial<RecurrenceRule>} */ ({});
  /**
   * Where the week starts in a rule over more than one week.
   * @type {import("../utils/recurrence.js").Weekday | undefined}
   */
  let ruleWeekStart;
  let ends = "never";
  let count = /** @type {number | null} */ (10);
  let until = /** @type {Date | null} */ (null);
  /** @type {string | undefined} */
  let lastValue;
  /** @type {string | undefined} */
  let lastDay;

  $: anchor = startDate ?? FALLBACK_START;
  $: day = calendarDayOf(anchor);
  $: strings = { ...DEFAULT_TEXT, ...text };
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: format = createFormat(effectiveLocale);
  /**
   * @param {0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined} first
   * @param {string} tag
   * @returns {0 | 1 | 2 | 3 | 4 | 5 | 6}
   */
  function resolveWeekStart(first, tag) {
    return (
      first ??
      /** @type {0 | 1 | 2 | 3 | 4 | 5 | 6} */ (resolveWeekInfo(tag).firstDay)
    );
  }
  $: weekStart = resolveWeekStart(effectiveFirstDay, effectiveLocale);
  $: weekOrder = Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);
  $: weekdayOptions = weekOrder.map((weekday) => ({
    value: weekday,
    name: format.weekday(WEEKDAYS[weekday]),
    text: format.weekday(WEEKDAYS[weekday], "short"),
  }));
  $: choices = monthlyChoices(day);
  $: usualRules = usualRulesOf(startDate, frequencies);

  // `sync` writes state from inside a function, so it runs before every
  // statement that reads that state.
  $: sync(value, formatKey(day));

  /** @param {CalendarDay} date */
  function formatKey(date) {
    return `${date.year}-${date.month}-${date.day}`;
  }

  /**
   * @param {Date | undefined} start
   * @param {ReadonlyArray<RecurrenceFrequency>} offered
   * @returns {UsualRule[]}
   */
  function usualRulesOf(start, offered) {
    /** @type {UsualRule[]} */
    const rules = [
      { id: "daily", rule: { freq: "DAILY", interval: 1 } },
      {
        id: "weekdays",
        rule: {
          freq: "WEEKLY",
          interval: 1,
          byDay: WORKWEEK.map((weekday) => ({ day: weekday })),
        },
      },
    ];
    if (start) {
      const weekday = WEEKDAYS[start.getDay()];
      const nth = Math.ceil(start.getDate() / 7);
      rules.push(
        {
          id: "weekly",
          rule: { freq: "WEEKLY", interval: 1, byDay: [{ day: weekday }] },
        },
        {
          id: "monthly",
          rule: {
            freq: "MONTHLY",
            interval: 1,
            byDay: [{ day: weekday, nth: nth > 4 ? -1 : nth }],
          },
        },
        { id: "yearly", rule: { freq: "YEARLY", interval: 1 } },
      );
    }
    return rules.filter((usual) => offered.includes(usual.rule.freq));
  }

  /**
   * A rule without its end, and with its weekdays in one order, to compare.
   * @param {RecurrenceRule} source
   */
  function patternOf(source) {
    const byDay =
      source.freq === "WEEKLY"
        ? (source.byDay ?? [{ day: WEEKDAYS[anchor.getDay()] }])
            .slice()
            .sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day))
        : source.byDay;
    return formatRRule({
      ...source,
      byDay,
      count: undefined,
      until: undefined,
      weekStart: source.interval > 1 ? source.weekStart : undefined,
    });
  }

  /**
   * @param {Partial<RecurrenceRule>} pattern
   * @param {import("./recurrence-text.js").RecurrencePickerText} words
   * @param {import("./recurrence-text.js").RecurrenceFormat} names
   * @param {number} startDay
   */
  function monthlyLabel(pattern, words, names, startDay) {
    const days = (pattern.byDay ?? []).map(({ day: weekday, nth }) =>
      nth === undefined
        ? names.weekday(weekday)
        : words.monthNth(nth, names.weekday(weekday)),
    );
    if (days.length > 0) return names.list(days);
    return names.list(
      (pattern.byMonthDay ?? [startDay]).map((monthDay) =>
        monthDay === -1 ? words.monthLastDay : words.monthDay(monthDay),
      ),
    );
  }

  /** @type {Array<{ id: string; label: string }>} */
  $: monthlyOptions = [
    ...(monthlyOther
      ? [
          {
            id: "other",
            label: monthlyLabel(monthlyOther, strings, format, day.day),
          },
        ]
      : []),
    ...choices.map((option) => ({
      id: option.id,
      label: monthlyLabel(option, strings, format, day.day),
    })),
  ];

  /**
   * @param {string} nextValue
   * @param {string} nextDay
   */
  function sync(nextValue, nextDay) {
    const dayChanged = nextDay !== lastDay;
    lastDay = nextDay;
    if (nextValue !== lastValue) {
      readValue(nextValue);
    } else if (dayChanged) {
      // "Every week on Tuesday" was chosen for the start date, so it moves
      // with it. A custom rule names its days and stays.
      if (usualRules.some((usual) => usual.id === choice)) commit();
      else readValue(nextValue);
    }
  }

  /** @param {string} next */
  function readValue(next) {
    lastValue = next;
    monthlyOther = null;
    yearlyOther = {};
    ruleWeekStart = undefined;
    if (!next.trim()) {
      choice = "";
      rule = null;
      return;
    }
    const parsed = parseRRule(next);
    rule = parsed;
    if (!parsed) {
      choice = "unsupported";
      return;
    }
    const pattern = patternOf(parsed);
    choice =
      usualRules.find((usual) => patternOf(usual.rule) === pattern)?.id ??
      "custom";
    readFields(parsed);
    if (parsed.count !== undefined) ends = "count";
    else if (parsed.until) ends = "until";
    else ends = "never";
    count = parsed.count ?? count;
    until = parsed.until ?? until;
  }

  /** @param {RecurrenceRule} source */
  function readFields(source) {
    ({ freq, interval } = source);
    if (source.freq === "WEEKLY") {
      weekdays = (source.byDay ?? []).map(({ day }) => WEEKDAYS.indexOf(day));
      if (weekdays.length === 0) weekdays = [anchor.getDay()];
      if (source.interval > 1) ruleWeekStart = source.weekStart ?? "MO";
    } else if (source.freq === "MONTHLY") {
      const { byDay, byMonthDay } = source;
      const same = choices.find(
        (option) =>
          formatRRule({ freq: "MONTHLY", interval: 1, ...option }) ===
          formatRRule({ freq: "MONTHLY", interval: 1, byDay, byMonthDay }),
      );
      if (same) {
        monthly = same.id;
      } else if (byDay || byMonthDay) {
        monthly = "other";
        monthlyOther = { byDay, byMonthDay };
      } else {
        monthly = "day";
      }
    } else if (source.freq === "YEARLY") {
      const { byDay, byMonth, byMonthDay } = source;
      yearlyOther = { byDay, byMonth, byMonthDay };
    }
  }

  /** @returns {RecurrenceRule | null} */
  function buildRule() {
    if (choice === "" || choice === "unsupported") return null;
    const usual = usualRules.find((option) => option.id === choice);
    const next = usual ? { ...usual.rule } : buildCustomRule();
    if (ends === "count" && count) next.count = Math.max(1, Math.floor(count));
    else if (ends === "until" && until) next.until = until;
    return next;
  }

  /** @returns {RecurrenceRule} */
  function buildCustomRule() {
    /** @type {RecurrenceRule} */
    const next = { freq, interval: Math.max(1, Math.floor(interval ?? 1)) };
    if (freq === "WEEKLY") {
      const days = weekdays.length ? weekdays : [anchor.getDay()];
      next.byDay = weekOrder
        .filter((weekday) => days.includes(weekday))
        .map((weekday) => ({ day: WEEKDAYS[weekday] }));
      // Which week a day falls in decides every second week, so say where
      // the week starts when it is not Monday, the RFC default.
      const first = ruleWeekStart ?? WEEKDAYS[weekStart];
      if (next.interval > 1 && first !== "MO") next.weekStart = first;
    } else if (freq === "MONTHLY") {
      const pattern =
        monthly === "other" && monthlyOther
          ? monthlyOther
          : (choices.find((option) => option.id === monthly) ?? choices[0]);
      if (pattern.byDay) next.byDay = pattern.byDay;
      if (pattern.byMonthDay) next.byMonthDay = pattern.byMonthDay;
    } else if (freq === "YEARLY") {
      Object.assign(next, yearlyOther);
    }
    return next;
  }

  function commit() {
    const next = buildRule();
    rule = next;
    const formatted = next ? formatRRule(next) : "";
    lastValue = formatted;
    if (formatted !== value) {
      value = formatted;
      dispatch("change", { value, rule, disabledAction });
    }
  }

  /** @param {string} next */
  function choose(next) {
    if (next === choice) return;
    if (next === "custom") {
      // The fields start with the rule that was on.
      readFields(
        rule ?? {
          freq: frequencies.includes("WEEKLY") ? "WEEKLY" : frequencies[0],
          interval: 1,
        },
      );
    }
    choice = next;
    commit();
  }

  /** @param {string} next */
  function chooseUnit(next) {
    if (next === freq) return;
    freq = /** @type {RecurrenceFrequency} */ (next);
    monthly = "day";
    monthlyOther = null;
    yearlyOther = {};
    ruleWeekStart = undefined;
    if (weekdays.length === 0) weekdays = [anchor.getDay()];
    commit();
  }

  /** @param {string} next */
  function chooseMonthly(next) {
    if (next === monthly) return;
    monthly = next;
    commit();
  }

  function useLastDay() {
    if (rule) readFields(rule);
    choice = "custom";
    monthly = "lastDay";
    commit();
  }

  /** @param {string} next */
  function chooseEnds(next) {
    if (next === ends) return;
    ends = next;
    if (next === "until" && !until) {
      // A week of repeats gives the date field something to show.
      const [first = day] = rule ? occurrenceDays(rule, day, { limit: 1 }) : [];
      until = new Date(first.year, first.month, first.day + 7);
    }
    commit();
  }

  /** @param {CustomEvent} event */
  function handleUntil(event) {
    const picked = event.detail?.selectedDates?.[0];
    if (picked instanceof Date) {
      until = new Date(
        picked.getFullYear(),
        picked.getMonth(),
        picked.getDate(),
      );
      commit();
    }
  }

  /** @param {string} next */
  function chooseDisabledAction(next) {
    if (next === disabledAction) return;
    disabledAction = next === "next" ? "next" : "skip";
    dispatch("change", { value, rule, disabledAction });
  }

  $: context = { locale: effectiveLocale, startDate: anchor, format };
  $: summary = rule ? summaryText(rule, context) : "";
  $: usualOptions = usualRules.map((usual) => ({
    id: usual.id,
    label: summaryText(usual.rule, context),
  }));

  /**
   * The day some months don't have, or 0.
   * @param {RecurrenceRule | null} current
   * @param {number} startDay
   */
  function rareDayOf(current, startDay) {
    if (current?.freq !== "MONTHLY" || current.byDay) return 0;
    const days = current.byMonthDay ?? [startDay];
    return days.length === 1 && days[0] > 28 ? days[0] : 0;
  }

  /**
   * @param {RecurrenceRule | null} current
   * @param {CalendarDay} start
   */
  function isLeapDay(current, start) {
    if (current?.freq !== "YEARLY" || current.byDay) return false;
    const [month = start.month + 1] = current.byMonth ?? [];
    const [monthDay = start.day] = current.byMonthDay ?? [];
    return month === 2 && monthDay === 29;
  }

  $: rareDay = rareDayOf(rule, day.day);

  /** @type {(count: number) => import("../utils/recurrence.js").PlannedDay[]} */
  $: plan = (limit) => {
    /** @type {import("../utils/recurrence.js").PlannedDay[]} */
    const planned = [];
    if (!(rule && startDate && limit > 0)) return planned;
    for (const next of plannedDays(rule, day, disabledReason, disabledAction)) {
      planned.push(next);
      if (planned.length > limit) break;
    }
    return planned;
  };
  $: planned = plan(previewCount);
  $: hasMore = planned.length > previewCount;
  $: shown = planned.slice(0, previewCount);
  $: hasDisabled = shown.some((next) => next.status !== "on");

  /** @type {(date: CalendarDay) => string} */
  $: writeDay = (date) =>
    date.year === day.year
      ? format.shortDate(date.year, date.month, date.day)
      : format.fullDate(date.year, date.month, date.day);

  $: rows = shown.map((next) => {
    const reason = next.reason ?? "";
    const key = formatKey(next.day);
    if (next.status === "skipped") {
      return {
        key,
        label: writeDay(next.day),
        note: strings.skipped(reason),
        off: true,
        warning: false,
      };
    }
    if (next.status === "merged" && next.to) {
      return {
        key,
        label: writeDay(next.day),
        note: strings.merged(reason, writeDay(next.to)),
        off: true,
        warning: false,
      };
    }
    if (next.status === "moved" && next.to) {
      return {
        key,
        label: writeDay(next.to),
        note: strings.moved(reason, writeDay(next.day)),
        off: false,
        warning: false,
      };
    }
    const note = dayNote?.(
      new Date(next.day.year, next.day.month, next.day.day),
    );
    return {
      key,
      label: writeDay(next.day),
      note: typeof note === "string" ? note : (note?.text ?? ""),
      off: false,
      warning: typeof note === "object" && note.kind === "warning",
    };
  });

  $: untilDates = until ? [until] : [];
  $: units = frequencies.includes(freq) ? frequencies : [...frequencies, freq];
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));
</script>

<div
  bind:this={ref}
  {id}
  class:bx--form-item={true}
  class:bx--recurrence-picker={true}
  {...wrapperProps}
>
  <fieldset
    class:bx--recurrence-picker__fieldset={true}
    {disabled}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
  >
    <legend
      class:bx--label={true}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--disabled={disabled}>{labelText}</legend
    >
    <div class:bx--recurrence-picker__stack={true}>
      <Select
        id="{id}-rule"
        labelText={strings.repeats}
        helperText={choice === "unsupported" ? strings.unsupportedHelp : ""}
        selected={choice}
        {disabled}
        on:update={(event) => choose(String(event.detail))}
      >
        {#if choice === "unsupported"}
          <SelectItem value="unsupported" text={strings.unsupported} />
        {/if}
        <SelectItem value="" text={strings.doesNotRepeat} />
        {#each usualOptions as option (option.id)}
          <SelectItem value={option.id} text={option.label} />
        {/each}
        <SelectItem value="custom" text={strings.custom} />
      </Select>

      {#if choice === "custom"}
        <div
          role="group"
          aria-label={strings.custom}
          class:bx--recurrence-picker__custom={true}
        >
          <div class:bx--recurrence-picker__row={true}>
            <NumberInput
              id="{id}-interval"
              labelText={strings.interval}
              min={1}
              max={99}
              locale={effectiveLocale}
              {disabled}
              bind:value={interval}
              on:change={() => commit()}
            />
            <Select
              id="{id}-unit"
              labelText={strings.unit}
              selected={freq}
              {disabled}
              on:update={(event) => chooseUnit(String(event.detail))}
            >
              {#each units as option (option)}
                <SelectItem
                  value={option}
                  text={format.unit(UNITS[option], interval ?? 1)}
                />
              {/each}
            </Select>
          </div>

          {#if freq === "WEEKLY"}
            <div class:bx--form-item={true}>
              <span
                class:bx--label={true}
                class:bx--label--disabled={disabled}
                id="{id}-weekdays">{strings.weekdays}</span
              >
              <ToggleButtonGroup
                aria-labelledby="{id}-weekdays"
                required
                {disabled}
                bind:selected={weekdays}
                on:change={() => commit()}
              >
                {#each weekdayOptions as option (option.value)}
                  <ToggleButton value={option.value} aria-label={option.name}
                    >{option.text}</ToggleButton
                  >
                {/each}
              </ToggleButtonGroup>
            </div>
          {:else if freq === "MONTHLY"}
            <Select
              id="{id}-monthly"
              labelText={strings.monthlyPattern}
              selected={monthly}
              {disabled}
              on:update={(event) => chooseMonthly(String(event.detail))}
            >
              {#each monthlyOptions as option (option.id)}
                <SelectItem value={option.id} text={option.label} />
              {/each}
            </Select>
          {/if}
        </div>
      {/if}

      {#if rule}
        <div class:bx--recurrence-picker__row={true}>
          <Select
            id="{id}-ends"
            labelText={strings.ends}
            selected={ends}
            {disabled}
            on:update={(event) => chooseEnds(String(event.detail))}
          >
            <SelectItem value="never" text={strings.never} />
            <SelectItem value="until" text={strings.onDate} />
            <SelectItem value="count" text={strings.afterCount} />
          </Select>

          {#if ends === "count"}
            <NumberInput
              id="{id}-count"
              labelText={strings.count}
              min={1}
              max={999}
              locale={effectiveLocale}
              {disabled}
              bind:value={count}
              on:change={() => commit()}
            />
          {:else if ends === "until"}
            <DatePicker
              id="{id}-calendar"
              datePickerType="single"
              {dateFormat}
              locale={effectiveLocale}
              firstDayOfWeek={weekStart}
              minDate={startDate}
              selectedDates={untilDates}
              on:change={handleUntil}
            >
              <DatePickerInput
                id="{id}-until"
                labelText={strings.until}
                {disabled}
                placeholder={dateFormat}
              />
            </DatePicker>
          {/if}
        </div>

        <div class:bx--recurrence-picker__result={true}>
          <div role="status">
            <p
              class:bx--recurrence-picker__summary={true}
              class:bx--recurrence-picker__summary--disabled={disabled}
            >
              {summary}
            </p>
            {#if rareDay > 0}
              <p class:bx--recurrence-picker__skips={true}>
                {strings.monthsSkipped(rareDay)}
              </p>
            {:else if isLeapDay(rule, day)}
              <p class:bx--recurrence-picker__skips={true}>
                {strings.yearsSkipped}
              </p>
            {/if}
          </div>
          {#if rareDay > 0}
            <Button
              kind="ghost"
              size="small"
              class="bx--recurrence-picker__last-day"
              {disabled}
              on:click={useLastDay}>{strings.useLastDay}</Button
            >
          {/if}
          {#if startDate && previewCount > 0}
            <ol
              aria-label={strings.preview}
              class:bx--recurrence-picker__dates={true}
              class:bx--recurrence-picker__dates--disabled={disabled}
            >
              {#each rows as row (row.key)}
                <li
                  class:bx--recurrence-picker__date={true}
                  class:bx--recurrence-picker__date--off={row.off}
                >
                  <span class:bx--recurrence-picker__day={true}
                    >{row.label}</span
                  >
                  {#if row.note}
                    <span class:bx--recurrence-picker__note={true}>
                      {#if row.off}
                        <CloseOutline
                          class="bx--recurrence-picker__note-icon"
                        />
                      {:else if row.warning}
                        <WarningAltFilled
                          class="bx--recurrence-picker__note-icon bx--recurrence-picker__note-icon--warning"
                        />
                      {/if}
                      <span>{row.note}</span>
                    </span>
                  {/if}
                </li>
              {/each}
              {#if hasMore || rows.length === 0}
                <li
                  class:bx--recurrence-picker__date={true}
                  class:bx--recurrence-picker__date--off={true}
                >
                  {hasMore ? strings.more : strings.noDates}
                </li>
              {/if}
            </ol>
          {/if}
          {#if hasDisabled}
            <Layer class="bx--recurrence-picker__question">
              <Select
                id="{id}-disabled-action"
                labelText={strings.disabledAction}
                selected={disabledAction}
                {disabled}
                on:update={(event) =>
                  chooseDisabledAction(String(event.detail))}
              >
                <SelectItem value="skip" text={strings.skip} />
                <SelectItem value="next" text={strings.next} />
              </Select>
            </Layer>
          {/if}
        </div>
      {/if}
    </div>
  </fieldset>
</div>
