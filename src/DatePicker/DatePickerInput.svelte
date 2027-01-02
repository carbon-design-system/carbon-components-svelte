<script>
  /** @restProps {input} */

  /**
   * Set the size of the input.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the input type */
  export let type = "text";

  /** Specify the input placeholder text */
  export let placeholder = "";

  /**
   * Specify the Regular Expression for the input value.
   * By default, the pattern is derived from the parent
   * `DatePicker`'s `dateFormat` prop.
   * @type {string | undefined}
   */
  export let pattern = undefined;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /** Set to `true` to mark the input as read-only */
  export let readonly = false;

  /** Specify the helper text */
  export let helperText = "";

  /** Specify the ARIA label for the calendar icon */
  export let iconDescription = "";

  /** Set an id for the input element */
  export let id = useId("date-picker-input");

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /**
   * Set to `true` to mark the input as required. A wrapping `<form>` blocks
   * submission while it is empty, and the input shows its invalid state with
   * `requiredInvalidText` instead of the browser's error bubble.
   */
  export let required = false;

  /**
   * Specify the invalid state text shown when a required input blocks
   * submission. Cleared once the input changes. `invalid` and `invalidText`
   * take precedence.
   */
  export let requiredInvalidText = "Enter a date";

  /**
   * Specify the invalid state text for typed text that isn't a date. With a calendar it shows once the input loses focus or on
   * Enter; the "simple" type shows it when the text blocks submission.
   * Cleared once the input changes. `invalid` and `invalidText` take
   * precedence. Defaults to an example of the format, such as "Enter a date
   * like 12/24/2026", or to "Enter a valid date" with your own `pattern`.
   * @type {string | undefined}
   */
  export let patternInvalidText = undefined;

  /**
   * Specify the invalid state text for a typed date that the calendar doesn't
   * have, such as 02/30/2026. The "simple" type doesn't check it. Defaults to
   * `patternInvalidText`, or to "This day doesn't exist" without one.
   * @type {string | undefined}
   */
  export let noSuchDayText = undefined;

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Set a name for the input element.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  /** Set to `true` to select the input's text when it receives focus */
  export let selectTextOnFocus = false;

  import { getContext, tick } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import {
    DATE_TIME_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinCalendar from "../icons/Calendar.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { holdDuringPress } from "../utils/hold-during-press.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { formatDate, getCalendarLocale } from "./calendar-dates.js";
  import { isCalendarEvent } from "./calendar-registry.js";
  import {
    dateFormatToMultiplePattern,
    dateFormatToPattern,
  } from "./date-format-pattern.js";
  import { readBackDirection } from "./date-readback.js";

  const {
    Calendar = BuiltinCalendar,
    Close = BuiltinClose,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);

  /** @type {undefined | import("../DateTimePicker/date-time.js").DateTimeContext} */
  const dateTime = getContext(DATE_TIME_CONTEXT_KEY);
  const dateTimeView = dateTime?.view;

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable($$slots.decorator ? "active" : undefined);

  const {
    range,
    multiple,
    add,
    setReadonly,
    setDisabled,
    setValidation,
    hasCalendar,
    dateFormat,
    declareRef,
    inputIds,
    updateValue,
    handleFormReset,
    openCalendar,
    focusCalendar,
    inputValue,
    inputValueFrom,
    inputValueTo,
    isFluid,
    clearable,
    clearButtonLabelText,
    clear,
    locale,
    conjunction,
    unreadFields,
    formatExample,
    setFieldError,
    readBack,
    focusWithoutOpening,
  } = getContext("carbon:DatePicker");

  add({ id, labelText });

  $: actualPattern =
    pattern ??
    ($multiple ? dateFormatToMultiplePattern : dateFormatToPattern)(
      $dateFormat ?? "m/d/Y",
      getCalendarLocale($locale),
      $conjunction,
    );
  $: if (ref) declareRef({ id, ref });
  $: setReadonly(id, readonly);
  $: setDisabled(id, effectiveDisabled);
  /**
   * The constraint that blocked form submission, shown until the value
   * changes.
   * @type {undefined | "valueMissing" | "patternMismatch"}
   */
  let nativeError;
  let nativeErrorValue = "";
  // A calendar pick always matches the pattern, so only typed text needs the
  // submit-attempt listeners before the field is required.
  let typed = false;
  $: if (nativeError && shownValue !== nativeErrorValue) {
    nativeError = undefined;
  }
  $: unread = $unreadFields[$inputIds.indexOf(id)];
  $: isUnread = !!unread && !unread.hidden;
  $: closedText = isUnread ? unread?.closedText : undefined;
  $: missingText =
    isUnread && unread?.missing
      ? (noSuchDayText ?? patternInvalidText ?? "This day doesn't exist")
      : undefined;
  $: typedError =
    closedText ??
    missingText ??
    (isUnread || nativeError === "patternMismatch"
      ? (patternInvalidText ??
        (pattern
          ? "Enter a valid date"
          : `Enter a date like ${formatExample()}`))
      : "");
  $: shownInvalidText = invalid
    ? invalidText
    : nativeError === "valueMissing"
      ? requiredInvalidText
      : typedError || invalidText;

  let held = false;
  let isUnreadShown = false;
  $: if (!held) isUnreadShown = isUnread;

  let fieldError = "";
  $: setUnreadError(ref, isUnread ? typedError : "");

  /**
   * Blocks submission while the text isn't a date.
   *
   * @param {null | HTMLInputElement} input
   * @param {string} message
   */
  function setUnreadError(input, message) {
    if (!input || message === fieldError) return;
    fieldError = message;
    setFieldError(input, message);
  }

  /** @param {boolean} blocked */
  function handleNativeInvalid(blocked) {
    nativeErrorValue = shownValue;
    if (blocked) {
      nativeError = ref?.validity.valueMissing
        ? "valueMissing"
        : "patternMismatch";
    } else {
      nativeError = undefined;
    }
  }

  // Invalid/warn states are suppressed when the input is disabled or read-only.
  $: ownStatus = resolveValidationVisibility({
    invalid: invalid || !!nativeError || isUnreadShown,
    warn,
    disabled: effectiveDisabled,
    readonly,
  });
  $: dateTime?.report(
    "date",
    ownStatus.showInvalid ? shownInvalidText : undefined,
  );
  $: showInvalid = $dateTimeView?.date.invalid ?? ownStatus.showInvalid;
  $: showWarn = $dateTimeView?.date.warn ?? ownStatus.showWarn;
  $: isWrong = $dateTimeView?.date.wrong ?? showInvalid;
  $: shownErrorId = $dateTimeView
    ? $dateTimeView.errorId
    : shownInvalidText
      ? errorId
      : undefined;
  $: setValidation(id, showInvalid, showWarn);
  // While the clear button shows, it takes the decorative calendar icon's
  // place, so a narrow (range) input keeps room for the date.
  // A status icon takes the calendar's corner, except in fluid, where it
  // sits beside the message instead and the calendar keeps its place.
  $: showCalendarIcon =
    $hasCalendar && !showClear && ($isFluid || (!showInvalid && !showWarn));
  $: hasIcon = showInvalid || showWarn || showCalendarIcon;
  // One button, on the last input, clears the whole selection.
  $: showClear =
    $clearable &&
    !readonly &&
    !effectiveDisabled &&
    $inputIds[$inputIds.length - 1] === id &&
    ($unreadFields.some(Boolean) ||
      ($range
        ? $inputValueFrom !== "" || $inputValueTo !== ""
        : $inputValue !== ""));
  $: currentValue = $range
    ? $inputIds.indexOf(id) === 0
      ? $inputValueFrom
      : $inputValueTo
    : $inputValue;
  // `value` is empty for a date that can't be picked. Its text stays here.
  $: shownValue = unread?.closedText === undefined ? currentValue : unread.text;
  // The "multiple"-mode ghost overlay (see below) mirrors this instead of
  // `currentValue` directly: while a calendar exists, `updateValue` only
  // pushes typed keystrokes into the shared store on "change" (blur/Enter),
  // not "input", to avoid fighting the calendar's own value management. That
  // deliberate lag would otherwise leave the overlay showing stale text
  // while the (invisible) real input already has the freshly typed value.
  $: overlayValue = shownValue;
  // The calendar formats a timestamp in the input only, not in `value`.
  $: overlayText =
    typeof overlayValue === "number"
      ? formatDate(
          new Date(overlayValue),
          $dateFormat ?? "m/d/Y",
          getCalendarLocale($locale),
        )
      : overlayValue;
  // Each date is its own inline-block, so the ellipsis hides whole dates
  // and never cuts one in the middle.
  $: overlayDates =
    $multiple && overlayText
      ? $conjunction
        ? overlayText.split($conjunction)
        : [overlayText]
      : [];
  // While the input has focus, the overlay hides and the input shows its
  // own text, scrolled to the caret, so the part being edited is visible.
  let focused = false;
  $: ({ errorId, warnId, helperId } = buildFieldIds(id));

  // The text the user last typed here, and its date in words once the
  // input commits it (blur or Enter) as the same day. A calendar pick, a
  // clear or a new `value` of another day hides the words; typing again
  // hides them until the next commit, so they are never read mid-edit.
  let typedText = "";
  let editing = false;
  /** @type {ReturnType<import("./date-readback.js").ReadBack["read"]>} */
  let reading = null;
  /** @type {ReturnType<import("./date-readback.js").ReadBack["read"]>} */
  let shownReading = null;
  $: if (!held) shownReading = reading;
  $: readBackId = `readback-${id}`;
  $: replacesHelper = !!$readBack?.replacesHelper;
  // Fluid has no helper text. Its line is beside the label, so it only shows
  // the short text that is about every date.
  $: showReadBack =
    !!shownReading?.text &&
    !showInvalid &&
    !showWarn &&
    (!$isFluid || replacesHelper);
  $: otherReading =
    $isFluid || readonly || effectiveDisabled ? undefined : shownReading?.other;
  // Room for the line beside a fluid label, which ends in an ellipsis there.
  /** @type {null | HTMLElement} */
  let readBackRef = null;
  /** @type {string | undefined} */
  let readBackWidth;
  $: readBackWidth =
    $isFluid && showReadBack && readBackRef && shownReading
      ? `${readBackRef.scrollWidth}px`
      : undefined;
  $: helperShown = showReadBack && replacesHelper ? "" : helperText;
  $: readBackDir = showReadBack ? readBackDirection($locale) : undefined;
  $: (currentValue, $readBack, refreshReadBack());

  /** @param {Event} event */
  function handleTyping(event) {
    if (isCalendarEvent(event)) return;
    typedText = /** @type {HTMLInputElement} */ (event.target).value;
    editing = true;
    reading = null;
  }

  function handleCommit() {
    editing = false;
    refreshReadBack();
  }

  // Reads the input once the update settles: a calendar commit rewrites
  // its text in `dateFormat`, and a range writes its inputs after `$:`.
  function refreshReadBack() {
    if (!$readBack) {
      reading = null;
      return;
    }
    if (editing || (typedText === "" && !$readBack.replacesHelper)) return;
    tick().then(() => {
      if (editing || !ref) return;
      reading = $readBack ? $readBack.read(typedText, ref.value, ref) : null;
    });
  }

  // Goes through the input's events, as if the other date had been typed, so
  // the calendar and the consumer hear about it the same way.
  function takeOtherReading() {
    if (!ref || !otherReading) return;
    ref.value = otherReading.value;
    ref.dispatchEvent(new Event("input", { bubbles: true }));
    ref.dispatchEvent(new Event("change", { bubbles: true }));
    // The date is settled now, so don't offer the first one again.
    typedText = "";
    focusWithoutOpening(ref);
  }

  // Fluid fields render no helper text, as with the other fluid fields.
  $: describedBy = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    isFluid: $isFluid,
    invalidText: shownInvalidText,
    warnText,
    helperText: helperShown,
    errorId,
    warnId,
    helperId,
    includeErrorId: false,
  });

  function handleFocus() {
    focused = true;
    if (selectTextOnFocus && !effectiveDisabled && !$multiple) {
      tick().then(() => ref?.select());
    }
  }

  /**
   * Range mode has two DatePickerInputs sharing one reset handler. Attach
   * only to whichever declared itself first (the same check `declareRef`
   * uses to split `inputRef` from `inputRefTo`), so the restore runs once.
   */
  /**
   * @param {HTMLElement} node
   * @param {() => void} onReset
   */
  function attachFormReset(node, onReset) {
    if ($inputIds.indexOf(id) !== 0) return {};
    return formReset(node, onReset);
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:holdDuringPress={(isHeld) => (held = isHeld)}
  class:bx--date-picker-container={true}
  class:bx--date-picker-container--read-back={$isFluid && showReadBack}
  class:bx--date-picker--fluid--invalid={$isFluid && showInvalid}
  class:bx--date-picker--fluid--warn={$isFluid && showWarn}
  class:bx--date-picker--fluid--neutral={$isFluid && !showInvalid && !showWarn}
  class:bx--date-picker--fluid--disabled={$isFluid && effectiveDisabled}
  class:bx--date-picker--fluid--readonly={$isFluid &&
    readonly &&
    !showInvalid &&
    !showWarn}
  class={rootClass ?? ""}
  style={rootStyle}
  style:--ccs-read-back-width={readBackWidth}
>
  {#if labelText || $$slots.labelChildren}
    <label
      for={id}
      class:bx--label={true}
      class:bx--label--slotted={$isFluid && $$slots.labelChildren}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--disabled={effectiveDisabled}
      class:bx--label--readonly={readonly}
      use:titleWhenTruncated={{ enabled: $isFluid && !$$slots.labelChildren }}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  <div
    class:bx--date-picker-input__wrapper={true}
    class:bx--date-picker-input__wrapper--invalid={showInvalid}
    class:bx--date-picker-input__wrapper--warn={showWarn}
    class:bx--date-picker-input__wrapper--readonly={readonly}
    class:bx--date-picker-input__wrapper--disabled={effectiveDisabled}
    class:bx--date-picker-input__wrapper--ai-label={$aiLabelState === "active"}
    use:titleWhenTruncated={{
      measure: ".bx--date-picker__input-overlay > span",
      enabled: $multiple,
    }}
  >
    <input
      bind:this={ref}
      use:preserveFocusSelection={selectTextOnFocus &&
        !effectiveDisabled &&
        !$multiple}
      use:attachFormReset={handleFormReset}
      use:requiredInvalid={{
        enabled: required || typed,
        pattern: true,
        custom: isUnread,
        onChange: handleNativeInvalid,
      }}
      data-invalid={showInvalid || undefined}
      aria-invalid={isWrong ? "true" : undefined}
      aria-errormessage={isWrong ? shownErrorId : undefined}
      {id}
      {name}
      {placeholder}
      {type}
      pattern={actualPattern}
      {required}
      disabled={effectiveDisabled}
      {readonly}
      {...controlProps}
      aria-describedby={joinDescribedBy(
        describedBy,
        showReadBack && readBackId,
        $$restProps["aria-describedby"],
      )}
      value={shownValue}
      class:bx--date-picker__input={true}
      class:bx--date-picker__input--invalid={showInvalid}
      class:bx--date-picker__input--with-icon={hasIcon}
      class:bx--date-picker__input--with-clear={showClear}
      class:bx--date-picker__input--xs={effectiveSize === "xs"}
      class:bx--date-picker__input--sm={effectiveSize === "sm"}
      class:bx--date-picker__input--xl={effectiveSize === "xl"}
      class:bx--date-picker__input--ghost-text={$multiple && !focused}
      on:input
      on:input={(event) => {
        const { value: inputValue } = /** @type {HTMLInputElement} */ (
          event.target
        );
        typed = true;
        nativeError = undefined;
        overlayValue = inputValue;
        updateValue({
          type: "input",
          value: inputValue,
          input: event.currentTarget,
        });
      }}
      on:input={handleTyping}
      on:change={(event) => {
        updateValue({
          type: "change",
          value: event.currentTarget.value,
          input: event.currentTarget,
          fromCalendar: isCalendarEvent(event),
        });
      }}
      on:change={handleCommit}
      on:keydown
      on:keydown={(event) => {
        if (
          !readonly &&
          event.key === "ArrowDown" &&
          !event.ctrlKey &&
          !event.metaKey &&
          !isImeComposition(event) &&
          focusCalendar()
        ) {
          // The calendar only handles arrow keys on the input while it is
          // open and `allowInput` is off, so it never runs its own
          // preventDefault here; without this, moving focus into the
          // calendar also triggers the browser's native arrow-key page
          // scroll.
          event.preventDefault();
        }
      }}
      on:keyup
      on:focus
      on:focus={handleFocus}
      on:blur
      on:blur={() => {
        focused = false;
        // No `change` fires for text that was typed back to what it was.
        if (editing) handleCommit();
      }}
      on:paste
    />
    {#if $multiple}
      <div
        class:bx--date-picker__input={true}
        class:bx--date-picker__input-overlay={true}
        class:bx--date-picker__input-overlay--hidden={focused}
        class:bx--date-picker__input--with-icon={hasIcon}
        class:bx--date-picker__input--with-clear={showClear}
        class:bx--date-picker__input--xs={effectiveSize === "xs"}
        class:bx--date-picker__input--sm={effectiveSize === "sm"}
        class:bx--date-picker__input--xl={effectiveSize === "xl"}
        aria-hidden="true"
      >
        <!-- eslint-disable svelte/no-index-key -- overlay dates form a fixed range -->
        <span dir="auto"
          >{#each overlayDates as date, i (i)}{#if i}{$conjunction}{/if}<span
              >{date}</span
            >{/each}</span
        >
        <!-- eslint-enable svelte/no-index-key -->
      </div>
    {/if}
    {#if showClear}
      <button
        type="button"
        class:bx--date-picker__clear={true}
        class:bx--date-picker__clear--with-icon={showInvalid || showWarn}
        aria-label={$clearButtonLabelText}
        on:click={clear}
      >
        <Close />
      </button>
    {/if}
    {#if showInvalid}
      <WarningFilled
        class="bx--date-picker__icon bx--date-picker__icon--invalid"
      />
    {/if}
    {#if showWarn}
      <WarningAltFilled
        class="bx--date-picker__icon bx--date-picker__icon--warn"
      />
    {/if}
    {#if $$slots.decorator}
      <Decorator
        class="bx--field-decorator bx--date-picker-input-inner-wrapper--decorator"
        size={effectiveSize}
        state={aiLabelState}
      >
        <slot name="decorator" />
      </Decorator>
    {/if}
    {#if showCalendarIcon}
      <Calendar
        class="bx--date-picker__icon"
        aria-label={iconDescription}
        on:click={openCalendar}
      />
    {/if}
  </div>
  {#if showInvalid && !dateTime && ($isFluid || shownInvalidText)}
    <div
      class:bx--form-requirement={true}
      id={errorId}
      role={shownInvalidText ? "alert" : undefined}
    >
      {shownInvalidText || ""}
    </div>
  {/if}
  {#if showWarn && ($isFluid || warnText)}
    <div class:bx--form-requirement={true} id={warnId}>{warnText || ""}</div>
  {/if}
  {#if !$isFluid && !showInvalid && !showWarn && helperShown}
    <div
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
      id={helperId}
    >
      {helperShown}
    </div>
  {/if}
  {#if showReadBack}
    <div
      class:bx--form__helper-text={!$isFluid}
      class:bx--form__helper-text--disabled={!$isFluid && effectiveDisabled}
      class:bx--date-picker__read-back--below={!$isFluid}
      class:bx--date-picker__read-back--beside={$isFluid}
      id={readBackId}
    >
      <!-- prettier-ignore -->
      <bdi
        bind:this={readBackRef}
        dir={readBackDir}
        >{shownReading?.text}{#if otherReading}{otherReading.before}<span
            class:bx--date-picker__other-reading={true}
            ><button
              type="button"
              aria-label={otherReading.question}
              on:click={takeOtherReading}>{otherReading.label}</button
            >{otherReading.after}</span
          >{/if}</bdi
      >
    </div>
  {/if}
</div>
