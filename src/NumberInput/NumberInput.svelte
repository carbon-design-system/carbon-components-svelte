<script context="module">
  /**
   * Fold the `invalid` prop, a custom `validate` result, and the
   * auto-computed out-of-range state into one effective invalid flag.
   * Explicit `invalid` wins, then a custom validator, then the
   * auto-computed fallback.
   * @param {boolean} isInvalid
   * @param {boolean | undefined} isCustomValid
   * @param {boolean} isAutoInvalid
   * @returns {boolean}
   */
  function computeEffectiveInvalid(isInvalid, isCustomValid, isAutoInvalid) {
    if (isInvalid) return true;
    if (isCustomValid === false) return true;
    if (isCustomValid === true) return false;
    return isAutoInvalid;
  }

  /**
   * @param {string | undefined} locale
   * @param {Intl.NumberFormatOptions | undefined} options
   * @param {string | undefined} currency
   * @returns {Intl.NumberFormat | null}
   */
  function getFormatter(locale, options, currency) {
    if (currency)
      return getNumberFormatter(locale || "en-US", {
        currencyDisplay: "narrowSymbol",
        ...options,
        style: "currency",
        currency,
      });
    return locale ? getNumberFormatter(locale, options) : null;
  }
</script>

<script>
  /** @restProps {input} */

  /**
   * @typedef {"increment" | "decrement"} NumberInputTranslationId
   * @event {null | number} change - Dispatched when a value is committed: on leaving the edited field, a step, or the end of a drag on the label.
   * @event {null | number} input - Dispatched on every change of the value, while typing, stepping or dragging.
   * @event {{ value: null | number, direction: "up" | "down" }} click:stepper - Dispatched when a stepper button is clicked, after the value changed.
   * @event {{ event: FocusEvent, value: null | number }} blur - Dispatched when the field loses focus.
   * @event {{ event: FocusEvent, value: null | number, direction: "up" | "down" }} blur:stepper - Dispatched when a stepper button loses focus.
   * @event {{ by: number, done: boolean }} adjust - Dispatched instead of `input` and `change` for a step, with `mixed`. Add `by` to the value of each object. A drag on the label dispatches it many times, and a last time with `by: 0` and `done: true`.
   */

  /**
   * Set the size of the input.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the input value.
   * Use `null` to denote "no value".
   * Kept when the owning form resets; with `allowEmpty`, follows the field
   * instead.
   * @type {null | number}
   * @bindable writable
   */
  export let value = null;

  /**
   * Set to `true` when the field stands for several objects whose values
   * differ. It shows `mixedText` in place of the value, submits nothing, and
   * `required` doesn't block it. Typing dispatches `input` and `change` with
   * one value for all, and a step dispatches `adjust`.
   */
  export let mixed = false;

  /** Specify the text to show in the field while `mixed` */
  export let mixedText = "Mixed";

  /** Specify the step increment */
  export let step = 1;

  /**
   * Specify the maximum value.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify the minimum value.
   * @type {number | undefined}
   */
  export let min = undefined;

  /**
   * Provide the value stepping should begin at when the input is empty.
   * @type {number | undefined}
   */
  export let stepStartValue = undefined;

  /** Set to `true` for the input to be read-only */
  export let readonly = false;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   */
  export let fluid = false;

  /** Set to `true` to allow for an empty value */
  export let allowEmpty = false;

  /**
   * Set to `true` to preserve decimal input formatting.
   * When enabled, uses type="text" with inputmode="decimal" instead of type="number".
   * @type {boolean}
   * @example
   * ```svelte
   * <NumberInput allowDecimal={true} value="1.0" />
   * <NumberInput allowDecimal={true} value="2.00" />
   * ```
   */
  export let allowDecimal = false;

  /**
   * Specify a BCP 47 locale for number formatting.
   * When set, forces type="text" with inputmode="decimal"
   * and formats the display value using Intl.NumberFormat.
   * Unset, it uses the locale of `setLocaleContext` without grouping the
   * digits, as in `1234,5`.
   * @type {string | undefined}
   * @example
   * ```svelte
   * <NumberInput locale="de-DE" value={1234.5} />
   * <NumberInput locale="en-US" value={1234.5} />
   * ```
   */
  export let locale = undefined;

  /**
   * Specify Intl.NumberFormat options when `locale` or `setLocaleContext` is
   * set.
   * @type {Intl.NumberFormatOptions | undefined}
   * @example
   * ```svelte
   * <NumberInput locale="en-US" formatOptions={{ minimumFractionDigits: 2 }} value={1234.5} />
   * ```
   */
  export let formatOptions = undefined;

  /**
   * Specify an ISO 4217 code, such as `"EUR"`, for an amount of money.
   * Its sign stands in the field on the side `locale` puts it (`"en-US"` when
   * unset), its digits follow the currency, and an amount is read as people
   * paste it: `"€1,234.56"`, `"1.234,56 €"` or `"(12.50)"`. Text that isn't
   * an amount in this currency stays, with `invalidText`.
   * @type {string | undefined}
   * @example
   * ```svelte
   * <NumberInput currency="EUR" locale="de-DE" hideSteppers value={48200.5} />
   * ```
   */
  export let currency = undefined;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /** Set to `true` to hide the input stepper buttons */
  export let hideSteppers = false;

  /** Set to `true` to prevent the scroll wheel from changing the input value */
  export let disableWheel = false;

  /**
   * Set to `true` to change the value by dragging the label left or right.
   * Dragging toward the inline end raises the value: right, or left under
   * `dir="rtl"`. Every 4 pixels of travel moves one `step`; hold Shift to
   * move 10 steps.
   * Typing, arrow keys, and the steppers work as usual.
   */
  export let scrubbable = false;

  /** Set to `true` to select the input's text when it receives focus */
  export let selectTextOnFocus = false;

  /**
   * Custom validation function.
   * Receives the current raw input string and locale.
   * Return `true` to force valid, `false` to force invalid,
   * or `undefined` to defer to built-in validation.
   * @type {((value: string, locale: string | undefined) => boolean | undefined) | undefined}
   * @example
   * ```svelte
   * <NumberInput validate={(raw) => Number(raw) % 2 === 0} invalidText="Must be even" />
   * ```
   */
  export let validate = undefined;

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
   * `invalidText` take precedence. Without `invalidText`, also shown for
   * pasted text that isn't a number, for a group separator in the wrong
   * place, with `locale`, and for text that isn't an amount, with `currency`.
   */
  export let requiredInvalidText = "Enter a number";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Specify the helper text */
  export let helperText = "";

  /**
   * Specify text before the value, inside the field, such as a currency sign.
   * It isn't part of `value`.
   */
  export let prefix = "";

  /**
   * Specify text after the value, inside the field, such as a unit.
   * It isn't part of `value`.
   * The number ends at it, so a column of them lines up.
   */
  export let suffix = "";

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Override the default translation ids. Unset, it uses
   * `setTranslateContext`, then English.
   * @type {(id: NumberInputTranslationId) => string}
   */
  export let translateWithId = function translateWithId(id) {
    return translate?.(id) ?? defaultTranslations[id];
  };

  /**
   * Default translation ids.
   * @type {{ increment: "increment"; decrement: "decrement" }}
   */
  export const translationIds = {
    increment: "increment",
    decrement: "decrement",
  };

  /** Set an id for the input element */
  export let id = useId("number-input");

  /**
   * Specify a name attribute for the input.
   * With `locale`, `currency` or `allowDecimal`, the form submits the numeric value
   * (for example `1234.5`), not the formatted display text.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import FieldAffix from "../FieldAffix/FieldAffix.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import {
    STEPPER_REPEAT_DELAY_MS,
    STEPPER_REPEAT_INTERVAL_MS,
  } from "../constants/timing.js";
  import BuiltinAdd from "../icons/Add.svelte";
  import BuiltinEditOff from "../icons/EditOff.svelte";
  import BuiltinSubtract from "../icons/Subtract.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { isValidityClaimed } from "../utils/claimed-validity.js";
  import { estimateTextWidth } from "../utils/estimate-text-width.js";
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
  import { getNumberFormatter } from "../utils/intl-formatter-cache.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { toMoney } from "../utils/money.js";
  import {
    clamp,
    getAffixes,
    getDefaultValue,
    isGroupedForLocale,
    parse,
    parseLocaleValue,
    removeOwnText,
    roundToStep,
  } from "../utils/numeric-format.js";
  import { pointerDrag } from "../utils/pointer-drag.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { readNumber } from "../utils/read-number.js";
  import { reflectDefaultValue } from "../utils/reflect-default-value.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { getTranslateContext } from "../utils/translate-context.js";

  const localeContext = getLocaleContext();

  /** @type {Intl.NumberFormatOptions} */
  const NO_GROUPING = { useGrouping: false };

  const {
    Add = BuiltinAdd,
    EditOff = BuiltinEditOff,
    Subtract = BuiltinSubtract,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const SCRUB_STEP_PIXELS = 4;

  const translate = getTranslateContext();

  const defaultTranslations = {
    [translationIds.increment]: "Increment number",
    [translationIds.decrement]: "Decrement number",
  };

  const dispatch = createEventDispatcher();
  const formContext = getContext(FORM_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable($$slots.decorator ? "active" : undefined);

  /**
   * @param {boolean} isIncrementing
   * @param {number} [multiplier]
   */
  function updateValue(isIncrementing, multiplier = 1) {
    if (showsMixed) {
      adjust((isIncrementing ? 1 : -1) * multiplier, true);
      return;
    }
    // When the input is empty (null) or zero and stepStartValue is set,
    // jump directly to stepStartValue on the first step.
    if ((value === null || value === 0) && stepStartValue !== undefined) {
      value = stepStartValue;
      if (useTextMode) {
        inputValue = toText(value);
      } else if (ref) {
        ref.value = value.toString();
      }
    } else if (useTextMode) {
      const stepAmount = step * multiplier;
      const currentValue = value ?? getDefaultValue(stepStartValue, min);
      const newValue = roundToStep(
        isIncrementing
          ? clamp(currentValue + stepAmount, undefined, max)
          : clamp(currentValue - stepAmount, min, undefined),
        step,
        min,
        max,
        stepStartValue,
        money ? currentValue : undefined,
      );

      value = newValue;
      inputValue = toText(newValue);
    } else {
      // When allowEmpty is false and value is null, set to default value first
      if (!allowEmpty && value === null) {
        const defaultValue = getDefaultValue(stepStartValue, min);
        if (ref) {
          ref.value = defaultValue.toString();
        }
        value = defaultValue;
      }

      if (isIncrementing) {
        /** @type {HTMLInputElement} */ (ref).stepUp(multiplier);
      } else {
        /** @type {HTMLInputElement} */ (ref).stepDown(multiplier);
      }
      value = +(/** @type {HTMLInputElement} */ (ref).value);
    }

    dispatch("input", value);
    dispatch("change", value);
    if (mixed) endMixedEdit();
  }

  /**
   * @param {number} steps
   * @param {boolean} done
   */
  function adjust(steps, done) {
    // 0.3, not 0.30000000000000004.
    dispatch("adjust", { by: Number((steps * step).toPrecision(12)), done });
  }

  $: incrementLabel = translateWithId("increment");
  $: decrementLabel = translateWithId("decrement");
  $: autoInvalid =
    !showsMixed &&
    value !== null &&
    ((min !== undefined && value < min) || (max !== undefined && value > max));
  $: effectiveLocale = locale ?? $localeContext.locale;
  // The context reaches every field, also the one of a port or a year.
  $: effectiveFormat =
    formatOptions ?? (!locale && effectiveLocale ? NO_GROUPING : undefined);
  $: formatter = getFormatter(
    effectiveLocale,
    currency ? formatOptions : effectiveFormat,
    currency,
  );
  $: money = currency && formatter ? toMoney(formatter) : null;
  $: startText = showsMixed ? "" : money?.isBefore ? money.sign : prefix;
  $: endText = showsMixed ? "" : money && !money.isBefore ? money.sign : suffix;
  $: affixes =
    formatter && formatOptions?.style && formatOptions.style !== "decimal"
      ? getAffixes(formatter)
      : [];
  $: useTextMode = allowDecimal || !!formatter;
  // Probe the marks with the style being displayed: a locale's money can use
  // other marks than its plain numbers (fr-CH), and a percent shows no
  // decimal mark unless a fraction digit is forced.
  $: separatorParts = effectiveLocale
    ? getNumberFormatter(
        effectiveLocale,
        formatOptions?.style && formatOptions.style !== "decimal"
          ? {
              style: formatOptions.style,
              currency: formatOptions.currency,
              unit: formatOptions.unit,
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }
          : undefined,
      ).formatToParts(1234567.8)
    : null;
  $: groupSeparator = money
    ? money.marks.group
    : separatorParts
      ? (separatorParts.find((p) => p.type === "group")?.value ?? "")
      : "";
  $: decimalSeparator = separatorParts
    ? (separatorParts.find((p) => p.type === "decimal")?.value ?? ".")
    : ".";

  let inputValue = value?.toString() ?? "";
  /** @type {null | number | undefined} */
  let prevValue;
  /** @type {Intl.NumberFormat | null | undefined} */
  let prevFormatter;
  let userInputActive = false;
  let inputFocused = false;
  // Set while there is typed text in a `mixed` field.
  let mixedEdited = false;
  /**
   * `undefined` when nothing was typed since the last `change`.
   * @type {undefined | null | number}
   */
  let valueBeforeEdit;
  $: if (!mixed) {
    mixedEdited = false;
    valueBeforeEdit = undefined;
  }
  $: showsMixed = mixed && !mixedEdited;
  $: if (showsMixed) textInvalid = false;
  // These leave digits and separators of the text before. A composition has
  // the whole word as its data, also when one digit of it was deleted.
  const EDIT_TYPE = /^(delete|history|insertCompositionText)/;
  // The user typed or pasted a group separator. Those of a formatted value end
  // up in the wrong place when a digit is deleted, and the digits still count.
  let groupTyped = false;
  // The text after a paste. It can be a number of another locale.
  let pastedText = "";
  // The text has a group separator in the wrong place, isn't an amount of
  // `currency`, or was pasted and isn't a number, so it has no value.
  let textInvalid = false;
  let held = false;
  let textInvalidShown = false;
  $: if (!held) textInvalidShown = textInvalid;

  $: customValid =
    typeof validate === "function" && !showsMixed
      ? validate(
          useTextMode ? inputValue : String(value ?? ""),
          effectiveLocale,
        )
      : undefined;

  $: valueInvalid = computeEffectiveInvalid(invalid, customValid, autoInvalid);

  let requiredError = false;
  $: if (!required || value != null || textInvalid || showsMixed)
    requiredError = false;
  $: shownInvalidText =
    requiredError && !valueInvalid
      ? requiredInvalidText
      : invalidText || (textInvalidShown ? requiredInvalidText : "");

  let textError = "";
  // A message can't be empty, or it blocks nothing.
  $: setTextError(
    ref,
    textInvalid ? invalidText || requiredInvalidText || inputValue : "",
  );

  /**
   * Blocks a form submit while the text has no value.
   *
   * @param {null | HTMLInputElement} input
   * @param {string} message
   */
  function setTextError(input, message) {
    if (!input || message === textError || isValidityClaimed(input)) return;
    textError = message;
    input.setCustomValidity(message);
  }
  // Invalid/warn states are suppressed when the input is disabled or read-only.
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: valueInvalid || requiredError || textInvalidShown,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: isFluid = fluid || !!formContext?.isFluid;
  $: scrubEnabled = scrubbable && !effectiveDisabled && !readonly;
  // Neutral = neither invalid nor warn is showing.
  $: neutral = !showInvalid && !showWarn;
  $: hasErrorMessage = showInvalid && !!shownInvalidText;
  $: ({ errorId, warnId, helperId } = buildFieldIds(id));
  $: ariaLabel =
    $$props["aria-label"] ||
    "Numeric input field with increment and decrement buttons";

  // Only use inputValue tracking in text mode (allowDecimal or locale).
  // During user typing, don't interfere with inputValue — formatting
  // happens on blur (handleChange) and programmatic changes only.
  $: if (useTextMode) {
    const valueChanged = value !== prevValue;
    prevValue = value;
    // The formatter cache returns the same instance for equal options, so
    // this only changes when `locale` or `formatOptions` really do.
    const formatterChanged = formatter !== prevFormatter;
    prevFormatter = formatter;

    // "$12.50" in a euro field has a value once the currency is the dollar.
    if (money && textInvalid && formatterChanged && value === null) {
      groupTyped = true;
      const amount = readNumber(inputValue, money.marks);
      if (amount !== null) {
        value = amount;
        prevValue = amount;
        dispatch("change", value);
      }
    }

    if (userInputActive) {
      // Don't interfere with user typing
    } else if (value != null) {
      const valueStr = toText(value);
      const parsedInput = money
        ? readNumber(inputValue, money.marks)
        : effectiveLocale
          ? parseLocaleValue(
              inputValue,
              groupSeparator,
              decimalSeparator,
              formatOptions?.style,
              affixes,
            )
          : parse(inputValue);
      // Sync inputValue to value when:
      // - The numeric values differ AND input is valid (preserves "1.0" formatting)
      // - OR value changed programmatically (force sync even if input is temporarily invalid)
      // - OR the formatter changed, so the same value displays differently
      // This allows "1.5." to stay visible while user corrects their typo.
      if (
        (parsedInput !== value && parsedInput !== null) ||
        valueChanged ||
        formatterChanged
      ) {
        inputValue = valueStr;
        groupTyped = false;
      }
      textInvalid = false;
    } else if (value == null && inputValue !== "" && !textInvalid) {
      inputValue = "";
    }
  } else if (value != null) {
    textInvalid = false;
  }

  /**
   * @param {string} text
   * @param {boolean} [normalize] Tell thousands from decimals, without a locale.
   */
  function parseText(text, normalize) {
    if (money) {
      const { marks, isBefore } = money;
      // Editing a formatted amount moves its separators, not its digits.
      return readNumber(groupTyped ? text : text.split(marks.group).join(""), {
        ...marks,
        words: [...marks.words, isBefore ? suffix : prefix],
      });
    }
    const number = removeOwnText(text, [prefix, suffix]);
    return effectiveLocale
      ? parseLocaleValue(
          number,
          groupSeparator,
          decimalSeparator,
          formatOptions?.style,
          affixes,
        )
      : parse(number, normalize);
  }

  /**
   * Read a paste as the field's locale writes it, or else as another does.
   * @param {string} text
   */
  function readPasted(text) {
    const number = parseText(text, true);
    if (money || (number !== null && !hasInvalidGroup(text, number)))
      return number;
    return readNumber(text, {
      words: [...affixes, prefix, suffix],
      group: groupSeparator,
      decimal: decimalSeparator,
      percent: formatOptions?.style === "percent",
    });
  }

  // A form reset restores the field without an input event. Without
  // `allowEmpty` the field cannot be empty, so its value attribute follows
  // the current value (reflectDefaultValue) and a reset keeps it; with
  // `allowEmpty` the reset clears it. Either way, read the field back, and
  // keep a read-only field's state.
  function handleFormReset() {
    if (!ref) return;
    if (showsMixed) {
      ref.value = "";
      return;
    }
    if (readonly) {
      ref.value = useTextMode ? inputValue : String(value ?? "");
      return;
    }
    userInputActive = false;
    groupTyped = false;
    textInvalid = false;
    value = parseText(ref.value);
  }

  /** The field shows `mixedText` again, unless the page turns `mixed` off. */
  function endMixedEdit() {
    mixedEdited = false;
    valueBeforeEdit = undefined;
    tick().then(() => {
      if (showsMixed && ref) ref.value = "";
    });
  }

  /** @param {number} number */
  function toText(number) {
    if (money) return money.format(number);
    return formatter ? formatter.format(number) : number.toString();
  }

  /** @param {string} text */
  function countGroups(text) {
    return groupSeparator ? text.split(groupSeparator).length - 1 : 0;
  }

  /**
   * @param {string} text
   * @param {null | number} parsed
   */
  function hasInvalidGroup(text, parsed) {
    return (
      parsed !== null &&
      groupTyped &&
      separatorParts !== null &&
      !isGroupedForLocale(
        removeOwnText(text, [prefix, suffix]),
        separatorParts,
        affixes,
      )
    );
  }

  /**
   * Whether pasted text still isn't a number, also after typing in it.
   * @param {HTMLInputElement} input
   * @param {null | number} parsed
   * @param {boolean} pasted
   */
  function isUnread(input, parsed, pasted) {
    return (
      parsed === null &&
      (pasted ||
        (textInvalid && (input.value !== "" || input.validity.badInput)))
    );
  }

  /**
   * A native number field reads the "e" of "30 seconds" as an exponent, so
   * leave the field's own text out before the browser sees it.
   * @param {ClipboardEvent} event
   */
  function handlePaste(event) {
    if (useTextMode || readonly || effectiveDisabled) return;
    const text = event.clipboardData?.getData("text") ?? "";
    const number = removeOwnText(text, [prefix, suffix]);
    if (number === text || parse(number) === null) return;
    // The only edit that the browser can undo.
    if (document.execCommand?.("insertText", false, number))
      event.preventDefault();
  }

  /** @param {Event} event */
  function handleInput(event) {
    const input = /** @type {HTMLInputElement} */ (event.target);
    // Autofill can send a plain `Event`, which has neither.
    const { data, inputType = "" } = /** @type {InputEvent} */ (event);
    const pasted = inputType === "insertFromPaste";
    if (mixed) {
      if (valueBeforeEdit === undefined) valueBeforeEdit = value;
      if (showsMixed) inputValue = "";
      // A native number field has no `value` for text like "-".
      mixedEdited = input.value !== "" || input.validity.badInput;
    }
    if (useTextMode) {
      userInputActive = true;
      if (pasted) pastedText = input.value;
      // Digits pasted between others are an edit, like typed ones.
      const replaced =
        !EDIT_TYPE.test(inputType) && (!data || data === input.value);
      const groups = countGroups(input.value);
      if (groups === 0) groupTyped = false;
      else if (replaced || groups > countGroups(inputValue)) groupTyped = true;
      inputValue = input.value;
      // Only a paste is complete. "1,2" can be on its way to "1,234".
      const parsed =
        input.value === pastedText
          ? readPasted(input.value)
          : parseText(input.value);
      textInvalid = isUnread(input, parsed, pasted);
      if (textInvalid) {
        value = null;
        dispatch("input", value);
        return;
      }
      // Preserve last valid value when input is invalid (e.g., "1.5." with two decimals).
      // This provides better UX by letting users see and correct typos without losing data.
      if (parsed !== null || input.value === "" || input.value === "-") {
        value = parsed;
      }
    } else {
      value = parse(input.value);
      textInvalid = isUnread(input, value, pasted);
    }

    dispatch("input", value);
  }

  /** @param {Event} event */
  function handleChange(event) {
    commitText(/** @type {HTMLInputElement} */ (event.target));
    if (mixed) endMixedEdit();
  }

  /** @param {HTMLInputElement} input */
  function commitText(input) {
    userInputActive = false;
    const fromPaste = useTextMode && input.value === pastedText;
    let parsedValue = fromPaste
      ? readPasted(input.value)
      : parseText(input.value, useTextMode);

    textInvalid =
      (textInvalid && parsedValue === null) ||
      (money
        ? parsedValue === null && input.value !== ""
        : !fromPaste && hasInvalidGroup(input.value, parsedValue));
    if (textInvalid) {
      value = null;
      dispatch("change", value);
      return;
    }
    groupTyped = false;
    pastedText = "";

    // If allowEmpty is false and value would be null, use default value
    // This prevents the input from staying empty when allowEmpty is false
    if (!allowEmpty && parsedValue === null && input.value === "") {
      parsedValue = getDefaultValue(stepStartValue, min);
      if (useTextMode) {
        inputValue = toText(parsedValue);
        value = parsedValue;
      } else if (ref) {
        ref.value = parsedValue.toString();
        value = parsedValue;
      }
    } else if (
      useTextMode &&
      parsedValue === null &&
      input.value !== "" &&
      value !== null
    ) {
      // In text mode, normalize invalid input (e.g., "1.5.") back to
      // the last valid value on blur. This provides a clean UX where typos
      // are corrected when the user leaves the field.
      inputValue = toText(value);
    } else {
      value = parsedValue;
      // Format the display value on blur when locale is set
      if (formatter && value !== null) {
        inputValue = toText(value);
      } else if (useTextMode) {
        inputValue = removeOwnText(input.value, [prefix, suffix]);
      }
    }

    dispatch("change", value);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (readonly || effectiveDisabled) return;

    if (
      (useTextMode || showsMixed) &&
      !isImeComposition(event) &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      event.preventDefault();
      updateValue(event.key === "ArrowUp");
      return;
    }

    if (event.key === "PageUp" || event.key === "PageDown") {
      // Unlike Arrow keys, native number inputs don't step on Page Up/Down,
      // so handle it here regardless of useTextMode. Steps by 10x `step`,
      // clamped to min/max like a single step.
      event.preventDefault();
      updateValue(event.key === "PageUp", 10);
    }
  }

  let scrubLastX = 0;
  // Travel not yet converted into steps, so a slow drag still adds up and
  // switching Shift mid-drag doesn't jump.
  let scrubRemainder = 0;
  /** @type {null | number} */
  let scrubStartValue = null;
  // A drag that began on a mixed field reports steps until its release, also
  // once the values are equal and `mixed` is off.
  let scrubMixed = false;
  let scrubAdjusted = false;
  // 1 when dragging right raises the value, -1 in a right-to-left layout,
  // where the inline end is on the left.
  let scrubSign = 1;

  /**
   * Start a scrub on the label, unless scrubbing is off.
   * @param {PointerEvent} event
   * @returns {false | void} `false` declines the drag.
   */
  function handleScrubStart(event) {
    if (!scrubEnabled) return false;
    // Keep the press from selecting the label text. A click without
    // movement still focuses the input through the label.
    event.preventDefault();
    scrubLastX = event.clientX;
    scrubRemainder = 0;
    scrubStartValue = value;
    scrubMixed = showsMixed;
    scrubAdjusted = false;
    const node =
      event.currentTarget instanceof Element ? event.currentTarget : null;
    scrubSign =
      resolveLayoutDirection($layoutDirection, node) === "rtl" ? -1 : 1;
  }

  /**
   * Move the value one `step` per `SCRUB_STEP_PIXELS` of travel toward the
   * inline end, or 10 steps with Shift held.
   * @param {PointerEvent} event
   */
  function handleScrubMove(event) {
    scrubRemainder += (event.clientX - scrubLastX) * scrubSign;
    scrubLastX = event.clientX;
    const steps = Math.trunc(scrubRemainder / SCRUB_STEP_PIXELS);
    if (!steps) return;
    scrubRemainder -= steps * SCRUB_STEP_PIXELS;
    if (scrubMixed) {
      scrubAdjusted = true;
      adjust(steps * (event.shiftKey ? 10 : 1), false);
      return;
    }
    const current = value ?? getDefaultValue(stepStartValue, min);
    const next = roundToStep(
      clamp(current + steps * step * (event.shiftKey ? 10 : 1), min, max),
      step,
      min,
      max,
      stepStartValue,
      money ? current : undefined,
    );
    if (next === value) return;
    userInputActive = false;
    value = next;
    dispatch("input", value);
  }

  /** Dispatch `change` once, if the drag moved the value. */
  function handleScrubEnd() {
    if (scrubMixed) {
      if (scrubAdjusted) adjust(0, true);
      return;
    }
    if (value === scrubStartValue) return;
    dispatch("change", value);
    if (mixed) endMixedEdit();
  }

  /** @param {WheelEvent} event */
  function handleWheel(event) {
    if (disableWheel) event.preventDefault();
    // The browser steps a native number field from the value it holds.
    if (!showsMixed || useTextMode || readonly || effectiveDisabled) return;
    if (document.activeElement !== ref || !event.deltaY) return;
    event.preventDefault();
    if (!disableWheel) updateValue(event.deltaY < 0);
  }

  function handleInputFocus() {
    if (isFluid) inputFocused = true;
    if (selectTextOnFocus && !effectiveDisabled) {
      tick().then(() => ref?.select());
    }
  }

  /** @param {FocusEvent} event */
  function handleBlur(event) {
    if (isFluid) inputFocused = false;
    // Typed text that was deleted again changes nothing.
    if (valueBeforeEdit !== undefined) {
      userInputActive = false;
      value = valueBeforeEdit;
      endMixedEdit();
    }
    dispatch("blur", { event, value });
  }

  /**
   * @param {FocusEvent} event
   * @param {"up" | "down"} direction
   */
  function handleStepperBlur(event, direction) {
    stopRepeat();
    dispatch("blur:stepper", { event, value, direction });
  }

  /** @type {undefined | ReturnType<typeof setTimeout>} */
  let repeatTimer;
  // Set once a held stepper has stepped, so the click that ends the press
  // does not step again.
  let repeated = false;

  /**
   * A press shorter than `STEPPER_REPEAT_DELAY_MS` steps once, on click, so
   * moving off the button before release still cancels it. A longer press
   * steps every `STEPPER_REPEAT_INTERVAL_MS` until release, a min or max,
   * or the field turns disabled or read-only. Keys repeat on their own.
   * @param {PointerEvent} event
   * @param {boolean} isIncrementing
   */
  function startRepeat(event, isIncrementing) {
    stopRepeat();
    repeated = false;
    if (event.button !== 0 || !event.isPrimary || effectiveDisabled || readonly)
      return;
    const repeat = () => {
      if (effectiveDisabled || readonly) return stopRepeat();
      const previous = value;
      updateValue(isIncrementing);
      repeated = true;
      if (value === previous && !showsMixed) return stopRepeat();
      repeatTimer = setTimeout(repeat, STEPPER_REPEAT_INTERVAL_MS);
    };
    repeatTimer = setTimeout(repeat, STEPPER_REPEAT_DELAY_MS);
  }

  function stopRepeat() {
    clearTimeout(repeatTimer);
    repeatTimer = undefined;
  }

  /**
   * Stop on leave. A pointer that leaves while pressed ends the press with
   * no click; a touch leaves after its release, before its click.
   * @param {PointerEvent} event
   */
  function handleStepperPointerLeave(event) {
    stopRepeat();
    if (event.buttons) repeated = false;
  }

  /** @param {boolean} isIncrementing */
  function handleStepperClick(isIncrementing) {
    if (repeated) repeated = false;
    else updateValue(isIncrementing);
    dispatch("click:stepper", {
      value,
      direction: isIncrementing ? "up" : "down",
    });
  }

  onMount(() => stopRepeat);

  $: prefixId = `prefix-${id}`;
  $: suffixId = `suffix-${id}`;
  /** @type {undefined | string} */
  let prefixWidth;
  /** @type {undefined | string} */
  let suffixWidth;

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<!-- svelte-ignore a11y-mouse-events-have-key-events -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:holdDuringPress={(isHeld) => (held = isHeld)}
  class:bx--form-item={true}
  class:bx--number-input--fluid={isFluid}
  class:bx--number-input--fluid--focus={isFluid && inputFocused}
  class={rootClass ?? ""}
  style={rootStyle}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <div
    data-invalid={showInvalid || undefined}
    class:bx--number={true}
    class:bx--number--neutral={neutral}
    class:bx--number--helpertext={true}
    class:bx--number--readonly={readonly}
    class:bx--number--nolabel={hideLabel}
    class:bx--number--nosteppers={hideSteppers}
    class:bx--number--xs={effectiveSize === "xs"}
    class:bx--number--sm={effectiveSize === "sm"}
    class:bx--number--xl={effectiveSize === "xl"}
  >
    {#if $$slots.labelChildren || labelText}
      <label
        for={id}
        class:bx--label={true}
        class:bx--label--disabled={effectiveDisabled}
        class:bx--visually-hidden={hideLabel}
        class:bx--label--slotted={isFluid && $$slots.labelChildren}
        class:bx--label--scrubbable={scrubEnabled}
        use:titleWhenTruncated={{ enabled: isFluid && !$$slots.labelChildren }}
        use:pointerDrag={{
          enabled: scrubEnabled,
          onStart: handleScrubStart,
          onMove: handleScrubMove,
          onEnd: handleScrubEnd,
        }}
      >
        <slot name="labelChildren">{labelText}</slot>
      </label>
    {/if}
    <div
      class:bx--number__input-wrapper={true}
      class:bx--number__input-wrapper--warning={showWarn}
      class:bx--number__input-wrapper--ai-label={$aiLabelState === "active"}
      style:--ccs-prefix-width={startText
        ? (prefixWidth ?? estimateTextWidth(startText))
        : undefined}
      style:--ccs-suffix-width={endText
        ? (suffixWidth ?? estimateTextWidth(endText))
        : undefined}
      class:bx--field--prefix={!!startText}
      class:bx--field--suffix={!!endText}
      class:bx--field--amount={!!money}
      class:bx--field--suffix-decorator={!!endText &&
        $$slots.decorator &&
        !isFluid}
      class:bx--field--suffix-icon={!!endText &&
        !isFluid &&
        (readonly ? hideSteppers : showInvalid || showWarn)}
    >
      {#if useTextMode && name && !showsMixed}
        <!-- The visible input shows formatted text (for example 1,234.5);
             submit the number itself, like a native number input. -->
        <input
          type="hidden"
          {name}
          value={value ?? ""}
          disabled={effectiveDisabled}
          form={$$restProps.form}
        />
      {/if}
      <!-- NVDA ignores `readonly` on a number input and announces it as
        editable, so a read-only field renders as a text input. -->
      <input
        bind:this={ref}
        use:preserveFocusSelection={selectTextOnFocus && !effectiveDisabled}
        use:formReset={handleFormReset}
        use:requiredInvalid={{
          enabled: required || !!formatter || textInvalid,
          custom: textInvalid,
          onChange: (missing) => (requiredError = missing && !textInvalid),
        }}
        use:reflectDefaultValue={allowEmpty
          ? undefined
          : showsMixed
            ? ""
            : useTextMode
              ? inputValue
              : value}
        type={useTextMode || readonly ? "text" : "number"}
        inputmode="decimal"
        aria-errormessage={hasErrorMessage ? errorId : undefined}
        data-invalid={showInvalid || undefined}
        aria-invalid={showInvalid ? "true" : undefined}
        aria-label={labelText ||
        ($$slots.labelChildren && !$$props["aria-label"])
          ? undefined
          : ariaLabel}
        aria-readonly={readonly ? "true" : undefined}
        disabled={effectiveDisabled}
        {id}
        name={useTextMode || showsMixed ? undefined : name}
        {max}
        {min}
        {step}
        value={showsMixed ? "" : useTextMode ? inputValue : (value ?? "")}
        {readonly}
        required={required && !showsMixed}
        {...controlProps}
        placeholder={mixed ? mixedText : $$restProps.placeholder}
        aria-describedby={joinDescribedBy(
          startText && prefixId,
          endText && suffixId,
          resolveStatusDescribedBy({
            showInvalid,
            showWarn,
            invalidText: shownInvalidText,
            warnText,
            helperText,
            isFluid,
            errorId,
            warnId,
            helperId,
            includeErrorId: false,
          }),
          $$restProps["aria-describedby"],
        )}
        on:change={handleChange}
        on:input={handleInput}
        on:keydown={handleKeydown}
        on:keydown
        on:keyup
        on:focus={handleInputFocus}
        on:focus
        on:blur={handleBlur}
        on:paste={handlePaste}
        on:paste
        on:wheel|nonpassive={handleWheel}
      />
      {#if readonly && hideSteppers && !isFluid}
        <!-- Read-only steppers stay visible but inert and mark the state
          instead, so the icon only shows without them. -->
        <EditOff class="bx--text-input__readonly-icon" />
      {:else if !readonly}
        {#if showInvalid}
          <WarningFilled class="bx--number__invalid" />
        {/if}
        {#if showWarn}
          <WarningAltFilled
            class="bx--number__invalid bx--number__invalid--warning"
          />
        {/if}
      {/if}
      {#if startText}
        <FieldAffix
          id={prefixId}
          text={startText}
          disabled={effectiveDisabled}
          onMeasure={(width) => (prefixWidth = width)}
        />
      {/if}
      {#if endText}
        <FieldAffix
          end
          id={suffixId}
          text={endText}
          disabled={effectiveDisabled}
          onMeasure={(width) => (suffixWidth = width)}
        />
      {/if}
      {#if $$slots.decorator}
        <Decorator
          class="bx--field-decorator bx--number__inner-wrapper--decorator"
          size={effectiveSize}
          state={aiLabelState}
        >
          <slot name="decorator" />
        </Decorator>
      {/if}
      {#if !hideSteppers}
        <div class:bx--number__controls={true}>
          <button
            type="button"
            tabindex="-1"
            title={decrementLabel}
            aria-label={decrementLabel}
            class:bx--number__control-btn={true}
            class:down-icon={true}
            on:click={() => handleStepperClick(false)}
            on:pointerdown={(event) => startRepeat(event, false)}
            on:pointerup={stopRepeat}
            on:pointerleave={handleStepperPointerLeave}
            on:pointercancel={() => {
              stopRepeat();
              repeated = false;
            }}
            on:blur={(event) => handleStepperBlur(event, "down")}
            disabled={effectiveDisabled || readonly}
          >
            <Subtract class="down-icon" />
          </button>
          <div class:bx--number__rule-divider={true}></div>
          <button
            type="button"
            tabindex="-1"
            title={incrementLabel}
            aria-label={incrementLabel}
            class:bx--number__control-btn={true}
            class:up-icon={true}
            on:click={() => handleStepperClick(true)}
            on:pointerdown={(event) => startRepeat(event, true)}
            on:pointerup={stopRepeat}
            on:pointerleave={handleStepperPointerLeave}
            on:pointercancel={() => {
              stopRepeat();
              repeated = false;
            }}
            on:blur={(event) => handleStepperBlur(event, "up")}
            disabled={effectiveDisabled || readonly}
          >
            <Add class="up-icon" />
          </button>
          <div class:bx--number__rule-divider={true}></div>
        </div>
      {/if}
      {#if isFluid}
        <hr class:bx--number-input__divider={true} />
        {#if showInvalid}
          <div
            id={errorId}
            class:bx--form-requirement={true}
            role={shownInvalidText ? "alert" : undefined}
          >
            {shownInvalidText || ""}
          </div>
        {/if}
        {#if showWarn}
          <div id={warnId} class:bx--form-requirement={true}>
            {warnText || ""}
          </div>
        {/if}
      {/if}
    </div>
    {#if !isFluid && !showInvalid && !showWarn && helperText}
      <div
        id={helperId}
        class:bx--form__helper-text={true}
        class:bx--form__helper-text--disabled={effectiveDisabled}
      >
        {helperText}
      </div>
    {/if}
    {#if !isFluid && hasErrorMessage}
      <div id={errorId} class:bx--form-requirement={true} role="alert">
        {shownInvalidText}
      </div>
    {/if}
    {#if !isFluid && showWarn && warnText}
      <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
    {/if}
  </div>
</div>
