<script>
  /** @restProps {input} */

  /**
   * Specify the size of the input.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the input value.
   * With `parse`, it is always `HH:mm` on a 24-hour clock, or `""`.
   * Follows the field's value after the owning form resets, on every Svelte version.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /** Specify the input placeholder text */
  export let placeholder = "hh:mm";

  /**
   * Specify the `pattern` attribute for the input element.
   * Not used with `parse`.
   */
  export let pattern = "(1[012]|[1-9]):[0-5][0-9](\\s)?";

  /** Specify the `maxlength` input attribute. Not used with `parse`. */
  export let maxlength = 5;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /** Set to `true` to mark the input as read-only */
  export let readonly = false;

  /** Specify the label text */
  export let labelText = "";

  /**
   * Set to `true` to visually hide the label text. In the fluid variant,
   * the `TimePickerSelect` labels are hidden too.
   */
  export let hideLabel = false;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /**
   * Set to `true` to mark the field as required. A wrapping `<form>` blocks
   * submission while it is empty, and the field shows its invalid state with
   * `requiredInvalidText` instead of the browser's error bubble.
   */
  export let required = false;

  /**
   * Specify the invalid state text shown when a required field blocks
   * submission. Cleared once the field has a value. `invalid` and
   * `invalidText` take precedence.
   */
  export let requiredInvalidText = "Enter a time";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Specify the helper text */
  export let helperText = "";

  /** Set an id for the input element */
  export let id = useId("time-picker");

  /**
   * Specify a name attribute for the input.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   */
  export let fluid = false;

  /** Set to `true` to select the input's text when it receives focus */
  export let selectTextOnFocus = false;

  /**
   * Set to `true` to read the typed text as a time, such as 9, 930, 2pm or
   * 14h30, once the field loses focus or on Enter, and to add a list of
   * times. The field shows the time as `locale` writes it.
   */
  export let parse = false;

  /**
   * Specify the locale the time is written in with `parse`, such as
   * "2:30 PM" in `"en"` and "14:30" in `"de"`. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Specify the minutes between two times of the list, with `parse` */
  export let step = 30;

  /**
   * Specify the earliest time as `HH:mm`, with `parse`. Later than `max`,
   * the range goes over midnight.
   * @type {string | undefined}
   */
  export let min = undefined;

  /**
   * Specify the latest time as `HH:mm`, with `parse`.
   * @type {string | undefined}
   */
  export let max = undefined;

  /**
   * Specify the start for an end time as `HH:mm`, with `parse`. The list
   * begins after it, each time says how long it takes, and `value` moves
   * with it when it changes.
   * @type {string | undefined}
   */
  export let after = undefined;

  /**
   * Specify the invalid state text for a text that isn't a time, with
   * `parse`. Defaults to an example, "Enter a time like 9:30 AM".
   * @type {string | undefined}
   */
  export let parseInvalidText = undefined;

  /**
   * Build the invalid state text for a time that isn't from `min` to `max`,
   * with `parse`. It gets both as the field writes them.
   * @type {(range: { min: string | undefined; max: string | undefined }) => string}
   */
  export let rangeInvalidText = function rangeInvalidText({ min, max }) {
    if (!max) return `Enter a time from ${min}`;
    if (!min) return `Enter a time until ${max}`;
    return `Enter a time from ${min} to ${max}`;
  };

  /**
   * Build the text for how long it takes from `after`. `nextDay` is `true`
   * below a field whose time is on the next day.
   * @type {(minutes: number, nextDay: boolean) => string}
   */
  export let durationText = function durationText(minutes, nextDay) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const duration = [
      hours > 0 && `${hours} h`,
      (rest > 0 || hours === 0) && `${rest} min`,
    ]
      .filter(Boolean)
      .join(" ");
    return nextDay ? `${duration}, ends the next day` : duration;
  };

  /** Specify the label of the button that opens the list of times, with `parse` */
  export let timesText = "Show times";

  import { getContext, setContext, tick } from "svelte";
  import { readonly as readOnly, writable } from "svelte/store";
  import Stack from "../Stack/Stack.svelte";
  import {
    DATE_TIME_CONTEXT_KEY,
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
  } from "../constants/context-keys.js";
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
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import TimePickerField from "./TimePickerField.svelte";
  import {
    formatTime,
    isInRange,
    minutesBetween,
    toMinutes,
  } from "./time-text.js";

  const localeContext = getLocaleContext();

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const formContext = getContext(FORM_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);

  /** @type {undefined | import("../DateTimePicker/date-time.js").DateTimeContext} */
  const dateTime = getContext(DATE_TIME_CONTEXT_KEY);
  const dateTimeView = dateTime?.view;
  const groupReadonly = writable(readonly);
  const groupDisabled = writable(disabled);
  // Fluid selects show their own labels; hiding the picker's hides theirs.
  const groupHideLabel = writable(hideLabel);

  const timePickerContext = {
    isFluid: false,
    readonly: readOnly(groupReadonly),
    disabled: readOnly(groupDisabled),
    hideLabel: readOnly(groupHideLabel),
  };

  createIdScope(id);
  setContext("carbon:TimePicker", timePickerContext);

  function handleFocus() {
    if (selectTextOnFocus && !effectiveDisabled) {
      tick().then(() => ref?.select());
    }
  }

  // A form reset restores the field without an input event. Svelte 5 syncs
  // `bind:value` back on its own; Svelte 3 and 4 do not, so read the field.
  function handleFormReset() {
    if (ref) value = ref.value;
  }

  /** @param {boolean} blocked */
  function handleBlocked(blocked) {
    requiredError = blocked && !parseError && !$dateTimeView?.blocked;
  }

  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  let requiredError = false;
  $: if (!required || (value != null && value !== "")) requiredError = false;

  let unread = false;
  let editing = false;
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: minutes = parse ? toMinutes(value) : undefined;
  $: minMinutes = toMinutes(min);
  $: maxMinutes = toMinutes(max);
  $: afterMinutes = toMinutes(after);
  $: parseError =
    !parse || editing
      ? ""
      : unread
        ? (parseInvalidText ??
          `Enter a time like ${formatTime(570, effectiveLocale)}`)
        : dateTime ||
            minutes === undefined ||
            isInRange(minutes, minMinutes, maxMinutes)
          ? ""
          : rangeInvalidText({
              min:
                minMinutes === undefined
                  ? undefined
                  : formatTime(minMinutes, effectiveLocale),
              max:
                maxMinutes === undefined
                  ? undefined
                  : formatTime(maxMinutes, effectiveLocale),
            });
  $: duration =
    editing || $dateTimeView
      ? (!editing && $dateTimeView?.duration) || ""
      : minutes === undefined || afterMinutes === undefined
        ? ""
        : durationText(
            minutesBetween(afterMinutes, minutes),
            minutes < afterMinutes,
          );
  let held = false;
  let shown = { parseError: "", duration: "" };
  $: if (!held) shown = { parseError, duration };
  $: description = dateTime ? "" : shown.duration || helperText;

  $: shownInvalidText = invalid
    ? invalidText
    : shown.parseError || (requiredError ? requiredInvalidText : invalidText);
  $: ownStatus = resolveValidationVisibility({
    invalid: invalid || requiredError || !!shown.parseError,
    warn,
    disabled: effectiveDisabled,
    readonly,
  });
  $: dateTime?.report(
    "time",
    ownStatus.showInvalid ? shownInvalidText : undefined,
  );
  $: showInvalid = $dateTimeView?.time.invalid ?? ownStatus.showInvalid;
  $: showWarn = $dateTimeView?.time.warn ?? ownStatus.showWarn;
  $: isWrong = $dateTimeView?.time.wrong ?? showInvalid;
  $: shownErrorId = $dateTimeView
    ? $dateTimeView.errorId
    : shownInvalidText
      ? errorId
      : undefined;
  $: isFluid = fluid || !!formContext?.isFluid;
  $: timePickerContext.isFluid = isFluid;
  $: groupReadonly.set(readonly);
  $: groupDisabled.set(effectiveDisabled);
  $: groupHideLabel.set(hideLabel);
  $: fluidErrorText = showInvalid ? shownInvalidText : showWarn ? warnText : "";

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);

  $: fieldProps = {
    ...controlProps,
    id,
    name,
    locale: effectiveLocale,
    step,
    min: minMinutes,
    max: maxMinutes,
    after: afterMinutes,
    durationText,
    timesText,
    labelText,
    size: effectiveSize,
    disabled: effectiveDisabled,
    readonly,
    required,
    selectTextOnFocus,
    placeholder: $$props.placeholder ?? formatTime(540, effectiveLocale),
    customValidity: parseError || ($dateTimeView?.blocked ?? ""),
    onBlocked: handleBlocked,
    "data-invalid": showInvalid || undefined,
    "aria-invalid": isWrong ? /** @type {const} */ ("true") : undefined,
    "aria-errormessage": isWrong ? shownErrorId : undefined,
  };
</script>

<!-- svelte-ignore a11y-mouse-events-have-key-events -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:holdDuringPress={(isHeld) => (held = isHeld)}
  class:bx--form-item={true}
  class:bx--form-item--fit={!isFluid && !parse}
  class:bx--time-picker__form-item--fluid={isFluid}
  class={rootClass ?? ""}
  style={rootStyle}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#if isFluid}
    <div
      class:bx--time-picker--fluid={true}
      class:bx--time-picker--fluid--disabled={effectiveDisabled}
      class:bx--time-picker--fluid--invalid={showInvalid}
      class:bx--time-picker--fluid--warning={showWarn}
      class:bx--time-picker--readonly={readonly}
    >
      <div class:bx--time-picker--fluid__wrapper={true}>
        <div class:bx--time-picker__input={true}>
          <div
            class:bx--form-item={true}
            class:bx--text-input-wrapper={true}
            class:bx--text-input--fluid={true}
            class:bx--text-input-wrapper--readonly={readonly}
          >
            {#if labelText || $$slots.labelChildren}
              <label
                for={id}
                class:bx--label={true}
                class:bx--visually-hidden={hideLabel}
                class:bx--label--disabled={effectiveDisabled}
                class:bx--label--readonly={readonly}
                class:bx--label--slotted={$$slots.labelChildren}
                use:titleWhenTruncated={{ enabled: !$$slots.labelChildren }}
              >
                <slot name="labelChildren">{labelText}</slot>
              </label>
            {/if}
            {#if duration}
              <span id={helperId} class:bx--time-picker__field-duration={true}>
                <bdi>{duration}</bdi>
              </span>
            {/if}
            <div class:bx--text-input__field-outer-wrapper={true}>
              <div class:bx--text-input__field-wrapper={true}>
                {#if parse}
                  <TimePickerField
                    {...fieldProps}
                    bind:ref
                    bind:value
                    bind:unread
                    bind:editing
                    aria-describedby={joinDescribedBy(
                      resolveStatusDescribedBy({
                        showInvalid,
                        showWarn,
                        invalidText: shownInvalidText,
                        warnText,
                        helperText: duration,
                        errorId,
                        warnId,
                        helperId,
                        includeErrorId: false,
                      }),
                      $$restProps["aria-describedby"],
                    )}
                    class="bx--time-picker__input-field bx--text-input"
                    on:change
                    on:input
                    on:keydown
                    on:keyup
                    on:focus
                    on:focus={handleFocus}
                    on:blur
                    on:paste
                  />
                {:else}
                  <input
                    bind:this={ref}
                    use:preserveFocusSelection={selectTextOnFocus &&
                      !effectiveDisabled}
                    use:formReset={handleFormReset}
                    use:requiredInvalid={{
                      enabled: required,
                      onChange: (missing) => (requiredError = missing),
                    }}
                    bind:value
                    type="text"
                    aria-invalid={showInvalid ? "true" : undefined}
                    aria-errormessage={showInvalid && shownInvalidText
                      ? errorId
                      : undefined}
                    {pattern}
                    {placeholder}
                    {maxlength}
                    {id}
                    {name}
                    disabled={effectiveDisabled}
                    readonly={readonly || undefined}
                    {required}
                    {...controlProps}
                    aria-describedby={joinDescribedBy(
                      resolveStatusDescribedBy({
                        showInvalid,
                        showWarn,
                        invalidText: shownInvalidText,
                        warnText,
                        errorId,
                        warnId,
                        includeErrorId: false,
                      }),
                      $$restProps["aria-describedby"],
                    )}
                    class:bx--time-picker__input-field={true}
                    class:bx--text-input={true}
                    on:change
                    on:input
                    on:keydown
                    on:keyup
                    on:focus
                    on:focus={handleFocus}
                    on:blur
                    on:paste
                  />
                {/if}
              </div>
            </div>
          </div>
        </div>
        <slot />
      </div>
      {#if showInvalid || showWarn}
        <hr class:bx--time-picker__divider={true} />
        <div
          id={showInvalid ? errorId : warnId}
          role={showInvalid && shownInvalidText ? "alert" : undefined}
          class:bx--form-requirement={true}
        >
          {fluidErrorText}
        </div>
      {/if}
      {#if showInvalid}
        <WarningFilled
          class="bx--time-picker__icon bx--time-picker__icon--invalid"
        />
      {:else if showWarn}
        <WarningAltFilled
          class="bx--time-picker__icon bx--time-picker__icon--warn"
        />
      {/if}
    </div>
  {:else}
    <div
      class:bx--time-picker={true}
      class:bx--time-picker--invalid={showInvalid}
      class:bx--time-picker--warn={showWarn}
      class:bx--time-picker--readonly={readonly}
      class:bx--time-picker--xs={effectiveSize === "xs"}
      class:bx--time-picker--sm={effectiveSize === "sm"}
      class:bx--time-picker--xl={effectiveSize === "xl"}
    >
      <div
        class:bx--time-picker__input={true}
        class:bx--time-picker__input--parse={parse}
      >
        {#if labelText || $$slots.labelChildren}
          <label
            for={id}
            class:bx--label={true}
            class:bx--visually-hidden={hideLabel}
            class:bx--label--disabled={effectiveDisabled}
            class:bx--label--readonly={readonly}
          >
            <slot name="labelChildren">{labelText}</slot>
          </label>
        {/if}
        <!-- Wraps so the selects move to a second row in a narrow container. -->
        <Stack orientation="horizontal" gap={0} wrap="wrap">
          <div
            data-invalid={showInvalid || undefined}
            data-warn={showWarn || undefined}
            class:bx--text-input__field-wrapper={true}
            class:bx--text-input__field-wrapper--warning={showWarn}
            class:bx--time-picker__field={parse}
            style:width="auto"
          >
            {#if showInvalid}
              <WarningFilled class="bx--text-input__invalid-icon" />
            {:else if showWarn}
              <WarningAltFilled
                class="bx--text-input__invalid-icon bx--text-input__invalid-icon--warning"
              />
            {/if}
            {#if parse}
              <TimePickerField
                {...fieldProps}
                bind:ref
                bind:value
                bind:unread
                bind:editing
                aria-describedby={joinDescribedBy(
                  resolveStatusDescribedBy({
                    showInvalid,
                    showWarn,
                    invalidText: shownInvalidText,
                    warnText,
                    helperText: description,
                    errorId,
                    warnId,
                    helperId,
                    includeErrorId: false,
                  }),
                  $$restProps["aria-describedby"],
                )}
                class={[
                  "bx--time-picker__input-field bx--text-input",
                  showInvalid && "bx--text-input--invalid",
                  showWarn && "bx--text-input--warning",
                ]
                  .filter(Boolean)
                  .join(" ")}
                on:change
                on:input
                on:keydown
                on:keyup
                on:focus
                on:focus={handleFocus}
                on:blur
                on:paste
              />
            {:else}
              <input
                bind:this={ref}
                use:preserveFocusSelection={selectTextOnFocus &&
                  !effectiveDisabled}
                use:formReset={handleFormReset}
                use:requiredInvalid={{
                  enabled: required,
                  onChange: (missing) => (requiredError = missing),
                }}
                bind:value
                type="text"
                data-invalid={showInvalid || undefined}
                aria-invalid={showInvalid ? "true" : undefined}
                aria-errormessage={showInvalid && shownInvalidText
                  ? errorId
                  : undefined}
                {pattern}
                {placeholder}
                {maxlength}
                {id}
                {name}
                disabled={effectiveDisabled}
                readonly={readonly || undefined}
                {required}
                {...controlProps}
                aria-describedby={joinDescribedBy(
                  resolveStatusDescribedBy({
                    showInvalid,
                    showWarn,
                    invalidText: shownInvalidText,
                    warnText,
                    helperText,
                    errorId,
                    warnId,
                    helperId,
                    includeErrorId: false,
                  }),
                  $$restProps["aria-describedby"],
                )}
                class:bx--time-picker__input-field={true}
                class:bx--text-input={true}
                class:bx--text-input--invalid={showInvalid}
                class:bx--text-input--warning={showWarn}
                on:change
                on:input
                on:keydown
                on:keyup
                on:focus
                on:focus={handleFocus}
                on:blur
                on:paste
              />
            {/if}
          </div>
          <slot />
        </Stack>
      </div>
    </div>
    {#if showInvalid && !dateTime}
      {#if shownInvalidText}
        <div id={errorId} class:bx--form-requirement={true} role="alert">
          {shownInvalidText}
        </div>
      {/if}
    {:else if showWarn && !dateTime}
      {#if warnText}
        <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
      {/if}
    {:else if description}
      <div
        id={helperId}
        class:bx--form__helper-text={true}
        class:bx--form__helper-text--disabled={effectiveDisabled}
      >
        {#if duration}<bdi>{duration}</bdi>{:else}{helperText}{/if}
      </div>
    {/if}
  {/if}
</div>
