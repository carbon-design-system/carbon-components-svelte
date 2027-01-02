<script>
  /**
   * @restProps {button}
   * @event change Fires on Apply, with the new `value` and its days.
   * @type {object}
   * @property {import("./date-range.js").DateRangeValue} value
   * @property {Date} from
   * @property {Date} to
   * @property {boolean} compare
   * @property {null | import("./date-range.js").DateRange} before The days to compare with.
   */

  /**
   * @event {null} open
   * @event {null} close
   */

  /**
   * Specify the range: `{ preset }` with the `id` of one of the `presets`, which
   * moves with today, or `{ from, to }` with two days written as
   * `"2026-12-02"`. Plain text, so it can be kept in a link or a saved view.
   * @type {null | import("./date-range.js").DateRangeValue}
   * @bindable writable
   */
  export let value = null;

  /**
   * The first and last day of `value` as `Date`s, or `null` without a range.
   * @type {null | import("./date-range.js").DateRange}
   * @bindable readonly
   */
  export let dates = null;

  /**
   * The named ranges, such as "Last 30 days". `value` is counted from today each
   * time it is read; `datePresets` has the usual ones. A range is cut to
   * `minDate` and `maxDate`, and is disabled when nothing of it is left.
   * @type {ReadonlyArray<import("./date-presets.js").DateRangePreset>}
   */
  export let presets = [];

  /**
   * Specify the first day that can be picked, as a `Date` or `"2026-12-02"`.
   * @type {undefined | string | Date}
   */
  export let minDate = undefined;

  /**
   * Specify the last day that can be picked, as a `Date` or `"2026-12-02"`.
   * @type {undefined | string | Date}
   */
  export let maxDate = undefined;

  /**
   * Specify the most days a range may have, counting both ends.
   * The label of the second field says it.
   * @type {undefined | number}
   */
  export let maxRangeDays = undefined;

  /**
   * Set to `true` to offer to compare the range with as many days right
   * before it.
   */
  export let comparable = false;

  /**
   * Set to `true` to compare. Only works with `comparable`.
   * @bindable writable
   */
  export let compare = false;

  /**
   * Set to `true` to open the dialog.
   * @bindable writable
   */
  export let open = false;

  /**
   * Set the size of the field.
   * Also accepts Carbon v11's `"md"` (the 40px default) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the type of date range picker. The inline one is as wide as its
   * text, without a fill or a line.
   * @type {"default" | "inline"}
   */
  export let type = "default";

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context.
   * Cannot be combined with the inline variant.
   */
  export let fluid = false;

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the text of the field without a range */
  export let placeholder = "Choose dates";

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /**
   * Specify the locale of the calendar and of the days in the field.
   * English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the first day of the week, from 0 (Sunday) to 6 (Saturday).
   * Overrides the locale's own first day.
   * @type {undefined | 0 | 1 | 2 | 3 | 4 | 5 | 6}
   */
  export let firstDayOfWeek = undefined;

  /** Specify the format of the two date fields */
  export let dateFormat = "m/d/Y";

  /** Specify the placeholder of the two date fields */
  export let datePlaceholder = "mm/dd/yyyy";

  /** Specify the label of the first date field */
  export let fromText = "From";

  /** Specify the label of the second date field */
  export let toText = "To";

  /** Specify the accessible name of the list of `presets` */
  export let presetsLabelText = "Named ranges";

  /** Specify the last name in the list, which is on when days are picked */
  export let customText = "Custom";

  /** Specify the text of the button that closes without a change */
  export let cancelText = "Cancel";

  /** Specify the text of the button that applies the range */
  export let applyText = "Apply";

  /**
   * Specify how `maxRangeDays` is said, in the label of the second field.
   * @type {(days: number) => string}
   */
  export let limitText = (days) => `${days} days at most`;

  /**
   * Specify the label of the checkbox of `comparable`. `days` is 0 while no
   * range is picked.
   * @type {(days: number) => string}
   */
  export let compareText = (days) => {
    if (days === 0) return "Compare with the days before";
    return days === 1
      ? "Compare with the day before"
      : `Compare with the ${days} days before`;
  };

  /**
   * Specify what screen readers hear as days are picked: what to do next, or
   * how many days are picked.
   * @type {(status: { step: "from" | "to" | "done"; days: number; limit: string }) => string}
   */
  export let statusText = ({ step, days, limit }) => {
    if (step === "from") return "Choose the first day";
    if (step === "to") {
      return limit ? `Choose the last day, ${limit}` : "Choose the last day";
    }
    return days === 1 ? "1 day" : `${days} days`;
  };

  /** Set an id for the field */
  export let id = useId("date-range-picker");

  /**
   * Obtain a reference to the button of the field.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, tick } from "svelte";
  import { readable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import { getCalendarLocale } from "../DatePicker/calendar-dates.js";
  import Popover from "../Popover/Popover.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
    LAYER_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinCalendar from "../icons/Calendar.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { dismiss } from "../utils/dismiss.js";
  import { createOpenCloseDispatcher } from "../utils/dispatch-open-close.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { trapFocus } from "../utils/trap-focus.js";
  import {
    countDays,
    presetRange,
    rangeBefore,
    rangeInWords,
    readDay,
    resolveValue,
    writeDay,
  } from "./date-range.js";

  const localeContext = getLocaleContext();

  const {
    Calendar = BuiltinCalendar,
    ChevronDown = BuiltinChevronDown,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  createIdScope(id);

  const dispatch = createEventDispatcher();
  const notifyOpenChange = createOpenCloseDispatcher(dispatch);
  const formContext = getContext(FORM_CONTEXT_KEY);
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);

  /** @type {import("svelte/store").Readable<1 | 2>} */
  const nextLayer = getContext(LAYER_CONTEXT_KEY) ?? readable(1);
  // The dialog has the color of a field on the page, so its own fields take
  // the color of the next layer.
  $: fieldColor = `var(--cds-field-0${$nextLayer + 1})`;

  let inDisabledFieldset = false;
  /** @type {null | HTMLDivElement} */
  let fieldRef = null;
  /** @type {null | HTMLDivElement} */
  let popoverRef = null;
  /** @type {null | HTMLDivElement} */
  let panelRef = null;
  /** @type {null | import("../DatePicker/calendar-api.js").DatePickerCalendar} */
  let calendar = null;

  // What is chosen in the dialog, and not applied yet.
  /** @type {undefined | string} */
  let draftPreset;
  /** @type {ReadonlyArray<Date>} */
  let draftDates = [];
  let draftCompare = false;
  let today = new Date();

  // Two months and the padding of the dialog, which ends 1rem from each side
  // of the window.
  const TWO_MONTHS_WINDOW = 632;
  /** @type {1 | 2} */
  let months = 2;

  function fitMonths() {
    months = window.innerWidth < TWO_MONTHS_WINDOW ? 1 : 2;
  }

  // Ahead of the statements that read the draft: Svelte 3 and 4 run each of
  // them once per update.
  let prevOpen = false;
  $: if (open !== prevOpen) {
    prevOpen = open;
    if (open) {
      if (typeof window !== "undefined") fitMonths();
      startDraft();
      handleOpened();
    }
  }

  $: effectiveDisabled = disabled || inDisabledFieldset;
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);
  $: inline = type === "inline";
  $: isFluid = !inline && (fluid || !!formContext?.isFluid);
  $: showInvalid = invalid && !effectiveDisabled;

  $: limits = readLimits(minDate, maxDate, maxRangeDays);
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: context = {
    today,
    firstDayOfWeek: effectiveFirstDay ?? localeFirstDay(effectiveLocale),
  };
  $: applied = resolveValue(value, presets, context, limits);
  $: setDates(applied.range);
  $: names = presets.map((preset) => ({
    id: preset.id,
    label: preset.label,
    range: presetRange(preset, context, limits),
  }));

  $: draft =
    draftDates.length === 2
      ? { from: draftDates[0], to: draftDates[1] }
      : undefined;
  $: days = draft ? countDays(draft) : 0;
  $: tooLong = !!maxRangeDays && days > maxRangeDays;
  $: before = draft && rangeBefore(draft);
  $: limit = maxRangeDays ? limitText(maxRangeDays) : "";
  $: status = statusText({ step: stepOf(draftDates), days, limit });
  $: dayClass = markDaysBefore(comparable && draftCompare ? before : undefined);

  // A consumer class and style go on the root. The other rest props go on
  // the button.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
  $: hasLabel = !!labelText || $$slots.labelChildren;
  $: labelId = `${id}-label`;
  // The button points at itself for its own `aria-label`, so the range stays
  // a part of its name.
  $: namedBy =
    controlProps["aria-labelledby"] ??
    (hasLabel && !controlProps["aria-label"] ? labelId : id);
  $: valueId = `${id}-value`;
  $: helperId = `${id}-helper`;
  $: errorId = `${id}-error`;
  $: dialogId = `${id}-dialog`;

  /**
   * @param {undefined | string | Date} minDate
   * @param {undefined | string | Date} maxDate
   * @param {undefined | number} maxRangeDays
   */
  function readLimits(minDate, maxDate, maxRangeDays) {
    return { min: readDay(minDate), max: readDay(maxDate), maxRangeDays };
  }

  /** @param {string} locale */
  function localeFirstDay(locale) {
    return getCalendarLocale(locale).firstDayOfWeek ?? 0;
  }

  /** @param {undefined | import("./date-range.js").DateRange} range */
  function setDates(range) {
    if (
      dates?.from.getTime() === range?.from.getTime() &&
      dates?.to.getTime() === range?.to.getTime()
    ) {
      return;
    }
    dates = range ?? null;
  }

  /** @param {ReadonlyArray<Date>} picked */
  function stepOf({ length }) {
    if (length === 0) return "from";
    return length === 1 ? "to" : "done";
  }

  /** @param {undefined | import("./date-range.js").DateRange} range */
  function markDaysBefore(range) {
    if (!range) return undefined;
    return (/** @type {Date} */ date) =>
      date >= range.from && date <= range.to
        ? "bx--date-picker__day--compared"
        : undefined;
  }

  function startDraft() {
    today = new Date();
    const current = resolveValue(
      value,
      presets,
      {
        today,
        firstDayOfWeek: effectiveFirstDay ?? localeFirstDay(effectiveLocale),
      },
      readLimits(minDate, maxDate, maxRangeDays),
    );
    draftPreset = current.preset?.id;
    draftDates = current.range ? [current.range.from, current.range.to] : [];
    draftCompare = compare;
  }

  // The last day is what people look for, so its month is the last on show.
  /** @param {undefined | Date} last */
  function showLastMonth(last) {
    if (!(calendar && panelRef && last)) return;
    const shown = panelRef.querySelectorAll(
      ".bx--date-picker__month-days",
    ).length;
    const first = new Date(last.getFullYear(), last.getMonth() - shown + 1, 1);
    const earliest =
      limits.min &&
      new Date(limits.min.getFullYear(), limits.min.getMonth(), 1);
    calendar.showMonth(earliest && earliest > first ? earliest : first);
  }

  /** @param {{ id: string, range?: import("./date-range.js").DateRange }} name */
  async function chooseName({ id: name, range }) {
    if (!range) return;
    draftPreset = name;
    draftDates = [range.from, range.to];
    await tick();
    showLastMonth(range.to);
  }

  function chooseCustom() {
    draftPreset = undefined;
  }

  /** @param {boolean} [keepFocus] */
  function close(keepFocus = false) {
    if (!open) return;
    open = false;
    if (!keepFocus && ref) focusQuietly(ref);
  }

  function apply() {
    if (!draft || tooLong) return;
    const next = draftPreset
      ? { preset: draftPreset }
      : { from: writeDay(draft.from), to: writeDay(draft.to) };
    value = next;
    if (comparable) compare = draftCompare;
    dispatch("change", {
      value: next,
      ...draft,
      compare: comparable && draftCompare,
      before: comparable && draftCompare ? rangeBefore(draft) : null,
    });
    close();
  }

  async function handleOpened() {
    await tick();
    if (!(open && panelRef)) return;
    const name = /** @type {null | HTMLElement} */ (
      panelRef.querySelector('[aria-pressed="true"]') ??
        panelRef.querySelector("input")
    );
    // A portal places the dialog a frame later.
    if (name) focusQuietly(name, { preventScroll: true });
  }

  $: notifyOpenChange(open);

  /** @type {null | import("../DatePicker/calendar-api.js").DatePickerCalendar} */
  let shownCalendar = null;
  $: if (calendar && calendar !== shownCalendar) {
    shownCalendar = calendar;
    tick().then(() => showLastMonth(draftDates[1]));
  }

  // In the capture phase, ahead of a `Modal` around the field, which closes
  // on the same key.
  /** @param {Event} event */
  function handleEscape(event) {
    const key = /** @type {KeyboardEvent} */ (event);
    if (key.key !== "Escape" || isImeComposition(key)) return;
    // There it goes back to the days.
    if (
      key.target instanceof Element &&
      key.target.closest(".bx--date-picker__month-select")
    ) {
      return;
    }
    key.stopPropagation();
    key.preventDefault();
    close();
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (isOutsideClick(event, [fieldRef, popoverRef])) close(true);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key !== "Tab" || event.defaultPrevented || !panelRef) return;
    trapFocus({ container: panelRef, event });
  }
</script>

<!-- svelte-ignore a11y-mouse-events-have-key-events -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(inside) => (inDisabledFieldset = inside)}
  use:dismiss={{
    enabled: open,
    listeners: [
      { type: "click", handler: handleOutsideClick },
      { type: "keydown", handler: handleEscape, options: { capture: true } },
      { type: "resize", handler: fitMonths },
    ],
  }}
  class:bx--form-item={true}
  class:bx--date-range-picker={true}
  class:bx--date-range-picker--fluid={isFluid}
  class:bx--date-range-picker--inline={inline}
  class:bx--date-range-picker--xs={effectiveSize === "xs"}
  class:bx--date-range-picker--sm={effectiveSize === "sm"}
  class:bx--date-range-picker--xl={effectiveSize === "xl"}
  class={rootClass ?? ""}
  style={rootStyle}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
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
    bind:this={fieldRef}
    data-invalid={showInvalid || undefined}
    class:bx--date-range-picker__field={true}
  >
    <button
      bind:this={ref}
      type="button"
      {...controlProps}
      {id}
      disabled={effectiveDisabled}
      aria-haspopup="dialog"
      aria-expanded={open ? "true" : "false"}
      aria-controls={open ? dialogId : undefined}
      aria-labelledby="{namedBy} {valueId}"
      {...showInvalid ? { "aria-invalid": "true" } : {}}
      aria-describedby={joinDescribedBy(
        showInvalid && invalidText && errorId,
        !showInvalid && helperText && !isFluid && helperId,
        controlProps["aria-describedby"],
      )}
      class:bx--date-range-picker__button={true}
      on:click={() => {
        if (open) close();
        else open = true;
      }}
      on:focus
      on:blur
    >
      {#if !isFluid}
        <Calendar class="bx--date-range-picker__icon" />
      {/if}
      <span id={valueId} class:bx--date-range-picker__value={true}>
        {#if applied.range}
          {#if applied.preset}
            <span class:bx--date-range-picker__name={true}
              >{applied.preset.label}</span
            >
          {/if}
          <span
            class:bx--date-range-picker__days={true}
            class:bx--date-range-picker__days--secondary={!!applied.preset}
            >{rangeInWords(applied.range, effectiveLocale)}</span
          >
        {:else}
          <span class:bx--date-range-picker__placeholder={true}
            >{placeholder}</span
          >
        {/if}
      </span>
      {#if showInvalid}
        <WarningFilled class="bx--date-range-picker__invalid-icon" />
      {/if}
      <ChevronDown
        class="bx--date-range-picker__chevron{open
          ? ' bx--date-range-picker__chevron--open'
          : ''}"
      />
    </button>
    <Popover
      bind:ref={popoverRef}
      {open}
      align="bottom-start"
      portalPopover={insideModal ? true : undefined}
      id={dialogId}
      role="dialog"
      aria-labelledby={hasLabel ? labelId : id}
      class="bx--date-range-picker__popover"
    >
      {#if open}
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          bind:this={panelRef}
          class:bx--date-range-picker__panel={true}
          class:bx--date-range-picker__panel--named={names.length > 0}
          style:--ccs-date-range-field={fieldColor}
          on:keydown={handleKeydown}
        >
          {#if names.length > 0}
            <div
              role="group"
              aria-label={presetsLabelText}
              class:bx--date-range-picker__names={true}
            >
              {#each names as name (name.id)}
                <button
                  type="button"
                  aria-pressed={draftPreset === name.id}
                  disabled={!name.range}
                  class:bx--date-range-picker__name-button={true}
                  on:click={() => chooseName(name)}
                >
                  {name.label}
                </button>
              {/each}
              <button
                type="button"
                aria-pressed={draftPreset === undefined}
                class:bx--date-range-picker__name-button={true}
                on:click={chooseCustom}
              >
                {customText}
              </button>
            </div>
          {/if}
          <div class:bx--date-range-picker__main={true}>
            <DatePicker
              bind:calendar
              bind:selectedDates={draftDates}
              inline
              fullWidth
              monthSelect
              datePickerType="range"
              {months}
              locale={effectiveLocale}
              firstDayOfWeek={effectiveFirstDay}
              {dateFormat}
              minDate={limits.min}
              maxDate={limits.max}
              {maxRangeDays}
              {dayClass}
              on:change={chooseCustom}
            >
              <DatePickerInput
                labelText={fromText}
                placeholder={datePlaceholder}
              />
              <DatePickerInput
                labelText={limit ? `${toText}, ${limit}` : toText}
                placeholder={datePlaceholder}
                invalid={tooLong}
              />
            </DatePicker>
            <span class:bx--visually-hidden={true} role="status">{status}</span>
            {#if comparable}
              <div class:bx--date-range-picker__compare={true}>
                <Checkbox
                  bind:checked={draftCompare}
                  labelText={compareText(days)}
                  disabled={!draft}
                >
                  <span
                    slot="labelChildren"
                    class:bx--date-range-picker__compare-label={true}
                  >
                    {compareText(days)}
                    {#if draftCompare && before}
                      <span class:bx--date-range-picker__before={true}
                        >{rangeInWords(before, effectiveLocale)}</span
                      >
                    {/if}
                  </span>
                </Checkbox>
              </div>
            {/if}
          </div>
          <div class:bx--date-range-picker__actions={true}>
            <Button kind="secondary" on:click={() => close()}>
              {cancelText}
            </Button>
            <Button disabled={!draft || tooLong} on:click={apply}>
              {applyText}
            </Button>
          </div>
        </div>
      {/if}
    </Popover>
  </div>
  {#if showInvalid && invalidText}
    <div
      id={errorId}
      role="alert"
      class:bx--form-requirement={true}
      class:bx--form-requirement--invalid={true}
    >
      {invalidText}
    </div>
  {:else if helperText && !isFluid}
    <div
      id={helperId}
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
    >
      {helperText}
    </div>
  {/if}
</div>
