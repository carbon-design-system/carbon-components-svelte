<script>
  /**
   * @event {{ value: string; code: string[] }} change
   * @event {{ value: string; code: string[] }} complete
   * @event {null} clear
   * @event {{ value: string }} paste
   * @slot {{}} labelChildren
   * @restProps {div}
   */

  /** Specify the number of input segments to render */
  export let count = 4;

  /**
   * The concatenated code value.
   *
   * Derived from `code` (i.e. `code.join("")`); bind to read the assembled
   * value. When `complete` is `true`, its length equals `count`. Each
   * character matches `pattern` when set, otherwise the active `type`:
   * `0-9` for `"numeric"`, `a-zA-Z0-9` for `"alphanumeric"`. Original casing
   * is preserved regardless of `uppercase`, which only affects the visual
   * rendering.
   * @bindable readonly
   */
  export let value = "";

  /**
   * The individual segment characters.
   *
   * `code` is the source of truth; its length tracks `count`. Each element is
   * either an empty string (unfilled segment) or a single character matching
   * `pattern` when set, otherwise the active `type`: `0-9` for `"numeric"`,
   * `a-zA-Z0-9` for `"alphanumeric"`.
   * Follows the segments when the owning form resets.
   * @type {string[]}
   * @bindable writable
   */
  export let code = [];

  /**
   * Specify the type of allowed characters.
   *
   * `"numeric"` allows `0-9`; `"alphanumeric"` allows `a-z`, `A-Z`, `0-9`.
   * When `pattern` is set, `pattern` decides which characters are accepted,
   * and `type` still sets each segment's `inputmode` (`"numeric"` shows a
   * numeric keypad on touch devices).
   * @type {"numeric" | "alphanumeric"}
   */
  export let type = "numeric";

  /**
   * Override the per-character validation used for typing and paste.
   *
   * Accepts a `RegExp` or a string compiled with `new RegExp(...)`. The
   * pattern is tested against each individual character, not the full
   * assembled value. When unset, `type` selects the preset (`"numeric"` or
   * `"alphanumeric"`). Set `type` to `"alphanumeric"` when the pattern
   * accepts letters, so touch keyboards offer them.
   * @type {RegExp | string | undefined}
   */
  export let pattern = undefined;

  /**
   * Set to `true` to visually display the characters in uppercase
   * while retaining the original casing of `value` and `code`.
   *
   * Only affects letters, so it is most useful with `type="alphanumeric"`.
   */
  export let uppercase = false;

  /**
   * Set to `true` to mask the segments.
   *
   * Each segment is masked when it is not focused, revealing its character
   * only while focused.
   */
  export let mask = false;

  /**
   * `true` when every segment is filled.
   * @bindable readonly
   */
  export let complete = false;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /**
   * Set the size of the input.
   * Inherits the parent `Form` size when unset, otherwise `"default"`.
   * Also accepts Carbon v11's `"md"` (`"default"`) and `"lg"` (`"xl"`).
   * @type {"default" | "xs" | "sm" | "xl" | "md" | "lg" | undefined}
   * @default "default"
   */
  export let size = undefined;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the helper text */
  export let helperText = "";

  /**
   * Placeholder shown in empty segments.
   *
   * Defaults to a placeholder in the fluid variant; non-fluid segments have no
   * placeholder unless this prop is set.
   * @type {string | undefined}
   */
  export let placeholder = undefined;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Set to `true` to mark the field as required */
  export let required = false;

  /**
   * Specify a name attribute for native form participation.
   *
   * When set, a hidden input mirrors the assembled `value` so the code is
   * included in FormData / form submissions. `required` stays on each
   * segment, since hidden inputs take no part in constraint validation.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate the
   * segments and the hidden `name` input with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Set to `true` to submit the closest form after a user edit (typing,
   * paste, or autofill) leaves every segment filled.
   *
   * Uses `form.requestSubmit()`, so constraint validation and `submit`
   * listeners run as for a submit button. Programmatic `code` changes do
   * not submit.
   */
  export let submitOnComplete = false;

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Set to `true` while the code is being verified.
   *
   * Shows a small spinner after the segments and sets `aria-busy` on the
   * fieldset. Edits are blocked, but the segments stay enabled so focus does
   * not move. Invalid and warning states are hidden while loading.
   */
  export let loading = false;

  /** Specify the accessible description of the loading spinner */
  export let loadingDescription = "Verifying code";

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   */
  export let fluid = false;

  /**
   * Set to `true` to select a segment's value when it receives focus,
   * including on click. Without this prop, browsers typically select the
   * value only on keyboard focus (for example, via Tab).
   */
  export let selectTextOnFocus = false;

  /**
   * Visually partition segments into groups with a decorative separator
   * between each group.
   *
   * Each entry is the number of segments in that group. Values must be
   * positive integers that sum to `count`. Invalid values are ignored and
   * segments render as a single contiguous row. Separators are decorative
   * only (`aria-hidden`); focus, paste, and value indices ignore them.
   * @type {number[] | undefined}
   * @example [3, 3]
   */
  export let groups = undefined;

  /**
   * Override the accessible label of each segment.
   *
   * `position` is 1-based. The default returns, for example,
   * `"Verification code digit 1 of 4"`, using `"Pin code"` when `labelText`
   * is empty and `"character"` instead of `"digit"` when `type` is
   * `"alphanumeric"`.
   * @type {(position: number, count: number, labelText: string, type: "numeric" | "alphanumeric") => string}
   */
  export let segmentLabelText = function segmentLabelText(
    position,
    count,
    labelText,
    type,
  ) {
    return `${labelText || "Pin code"} ${type === "numeric" ? "digit" : "character"} ${position} of ${count}`;
  };

  /**
   * Set an id for the first cell's input.
   * Each later cell's id derives from it as `{id}-{index}`, counting from
   * 0, so the second cell is `{id}-1`.
   */
  export let id = useId("pin-code-input");

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import LoadingSpinner from "../Loading/LoadingSpinner.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { normalizePinCodeInputSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();
  const formContext = getContext(FORM_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();
  $: effectiveSize = normalizePinCodeInputSize(size ?? $formSize ?? "default");

  /** @type {HTMLInputElement[]} */
  const inputs = [];
  let mounted = false;
  let prevComplete = false;
  let hadValue = false;
  let skipSelectOnFocus = false;
  /** @type {number} */
  let focusedIndex = -1;

  // Seed `code` from `value` if a value was provided without an explicit code.
  if (code.length === 0 && value) {
    code = value.split("").slice(0, count);
  }

  // Capture the seeded state so events only fire from user interaction.
  prevComplete = count > 0 && code.length === count && code.every(Boolean);
  hadValue = code.some(Boolean);

  /** @type {RegExp} */
  let charPattern;
  $: charPattern =
    pattern == null
      ? type === "numeric"
        ? /^[0-9]$/
        : /^[a-zA-Z0-9]$/
      : typeof pattern === "string"
        ? new RegExp(pattern)
        : pattern;

  $: if (code.length !== count) {
    code = Array.from({ length: count }, (_, index) => code[index] ?? "");
  }

  $: value = code.join("");
  $: complete = count > 0 && code.length === count && code.every(Boolean);
  // Validation states are suppressed in the read-only and disabled variants,
  // matching the other Carbon inputs, and while the code is being verified.
  $: ({ showInvalid: hasError, showWarn: hasWarn } =
    resolveValidationVisibility({
      invalid,
      warn,
      disabled: effectiveDisabled,
      readonly: readonly || loading,
    }));
  // Edits are blocked while read-only, disabled, or verifying.
  $: locked = readonly || effectiveDisabled || loading;
  // The spinner sits in a slot as wide as one segment, so its spacing
  // follows the segment size.
  $: loadingClass =
    effectiveSize === "xs"
      ? "bx--pin-code-input__loading bx--pin-code-input__loading--xs"
      : effectiveSize === "sm"
        ? "bx--pin-code-input__loading bx--pin-code-input__loading--sm"
        : effectiveSize === "xl"
          ? "bx--pin-code-input__loading bx--pin-code-input__loading--xl"
          : "bx--pin-code-input__loading";
  $: isFluid = fluid || !!formContext?.isFluid;
  $: segmentPlaceholder =
    placeholder === undefined ? (isFluid ? "–" : "") : placeholder;
  $: resolvedGroups = resolveGroups(groups, count);
  $: segmentItems = buildSegmentItems(resolvedGroups, count);

  // Naming and description belong on the fieldset, not the wrapper.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));

  $: legendId = `legend-${id}`;
  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  $: describedById = resolveStatusDescribedBy({
    showInvalid: hasError,
    showWarn: hasWarn,
    invalidText,
    warnText,
    helperText,
    isFluid,
    errorId,
    warnId,
    helperId,
    includeErrorId: false,
  });

  // Emit "complete" once when all segments fill, "clear" once when emptied.
  $: if (mounted && complete && !prevComplete) {
    prevComplete = true;
    dispatch("complete", { value, code });
  }
  $: if (mounted && !complete) prevComplete = false;
  $: anyValue = code.some(Boolean);
  $: if (mounted && !anyValue && hadValue) {
    hadValue = false;
    dispatch("clear");
  }
  $: if (anyValue) hadValue = true;

  /**
   * @param {number[] | undefined} groupSizes
   * @param {number} segmentCount
   * @returns {number[] | undefined}
   */
  function resolveGroups(groupSizes, segmentCount) {
    if (!groupSizes || groupSizes.length === 0) return undefined;
    if (!groupSizes.every((size) => Number.isInteger(size) && size > 0)) {
      return undefined;
    }
    const sum = groupSizes.reduce((total, size) => total + size, 0);
    if (sum !== segmentCount) return undefined;
    return groupSizes;
  }

  /**
   * @typedef {{ kind: "segment"; index: number } | { kind: "separator"; key: string }} SegmentItem
   */

  /**
   * @param {number[] | undefined} groupSizes
   * @param {number} segmentCount
   * @returns {SegmentItem[]}
   */
  function buildSegmentItems(groupSizes, segmentCount) {
    /** @type {SegmentItem[]} */
    const items = [];
    if (!groupSizes) {
      for (let index = 0; index < segmentCount; index++) {
        items.push({ kind: "segment", index });
      }
      return items;
    }

    let index = 0;
    for (let groupIndex = 0; groupIndex < groupSizes.length; groupIndex++) {
      for (let offset = 0; offset < groupSizes[groupIndex]; offset++) {
        items.push({ kind: "segment", index: index++ });
      }
      if (groupIndex < groupSizes.length - 1) {
        items.push({ kind: "separator", key: `sep-${groupIndex}` });
      }
    }
    return items;
  }

  // A form reset restores the segments without an input event, and the
  // hidden input keeps its value, so rebuild `code` from the segments.
  // Like the other form controls, a reset fires no events.
  function handleFormReset() {
    const next = Array.from({ length: count }, (_, index) => {
      const char = inputs[index]?.value ?? "";
      return char.length === 1 && isValidChar(char) ? char : "";
    });
    prevComplete = count > 0 && next.every(Boolean);
    hadValue = next.some(Boolean);
    code = next;
  }

  /** @type {(char: string) => boolean} */
  function isValidChar(char) {
    return charPattern.test(char);
  }

  /** @type {(index: number, char: string) => void} */
  function setChar(index, char) {
    const next = code.slice();
    next[index] = char;
    code = next;
    dispatch("change", { value: code.join(""), code });
    submitIfComplete();
  }

  // Wait for the flush so the hidden `name` input holds the new value and
  // `complete` listeners run before the form submits.
  async function submitIfComplete() {
    if (!submitOnComplete) return;
    if (!(count > 0 && code.length === count && code.every(Boolean))) return;
    await tick();
    // `.form` follows the `form` prop, so an outside form submits too.
    const owner = inputs[0]?.form;
    if (owner && typeof owner.requestSubmit === "function") {
      owner.requestSubmit();
    }
  }

  /** @type {(index: number, options?: { selectTextOnFocus?: boolean }) => void} */
  function focusInput(index, options = {}) {
    const input = inputs[index];
    if (input) {
      focusedIndex = index;
      const shouldSelect = options.selectTextOnFocus ?? selectTextOnFocus;
      skipSelectOnFocus = true;
      input.focus();
      if (shouldSelect) input.select();
      skipSelectOnFocus = false;
    }
  }

  /**
   * Distribute valid characters across segments, matching paste behavior:
   * a full-length code replaces every segment; otherwise fill from `index`.
   * @type {(index: number, chars: string[]) => void}
   */
  function fillFromChars(index, chars) {
    const next = code.slice();
    if (chars.length === count) {
      for (let i = 0; i < count; i++) next[i] = chars[i];
    } else {
      let cursor = index;
      for (const char of chars) {
        if (cursor >= count) break;
        next[cursor++] = char;
      }
    }
    code = next;
    dispatch("change", { value: code.join(""), code });
    submitIfComplete();

    const firstEmpty = code.findIndex((char) => !char);
    focusInput(firstEmpty === -1 ? count - 1 : firstEmpty);
  }

  /** @type {(index: number, event: Event) => void} */
  function handleInput(index, event) {
    const input = /** @type {HTMLInputElement} */ (event.target);
    if (locked) {
      input.value = code[index] ?? "";
      return;
    }

    const raw = input.value;
    // OS/password-manager autofill may insert the whole code into one field.
    if (raw.length > 1) {
      const chars = raw.split("").filter(isValidChar);
      if (chars.length === 0) {
        input.value = code[index] ?? "";
        return;
      }
      fillFromChars(index, chars);
      return;
    }

    const char = raw;
    if (char && !isValidChar(char)) {
      input.value = code[index] ?? "";
      return;
    }

    setChar(index, char);
    if (char && index < count - 1) focusInput(index + 1);
  }

  /**
   * The arrow key as an LTR page reads it. The segments run right to left
   * under `dir="rtl"`, so ArrowLeft and ArrowRight swap there. Read when the
   * key arrives.
   * @param {string} key
   */
  function inlineArrow(key) {
    if (key !== "ArrowLeft" && key !== "ArrowRight") return key;
    if (resolveLayoutDirection($layoutDirection, ref) !== "rtl") return key;
    return key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
  }

  /** @type {(index: number, event: KeyboardEvent) => void} */
  function handleKeydown(index, event) {
    switch (inlineArrow(event.key)) {
      case "Backspace":
        if (locked) break;
        if (!code[index] && index > 0) {
          event.preventDefault();
          setChar(index - 1, "");
          focusInput(index - 1);
        }
        break;
      case "ArrowLeft":
        if (index > 0) {
          event.preventDefault();
          focusInput(index - 1);
        }
        break;
      case "ArrowRight":
        if (index < count - 1) {
          event.preventDefault();
          focusInput(index + 1);
        }
        break;
      case "Delete":
        if (locked || !code[index]) break;
        setChar(index, "");
        break;
      default:
        if (locked) break;
        // maxlength="1" drops keystrokes into a filled segment; select its
        // content so the native insertion replaces the character.
        if (
          event.key.length === 1 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          !event.isComposing &&
          code[index]
        ) {
          const input = inputs[index];
          if (input && input.selectionStart === input.selectionEnd) {
            input.select();
          }
        }
        break;
    }
  }

  /** @type {(index: number, event: ClipboardEvent) => void} */
  function handlePaste(index, event) {
    event.preventDefault();
    if (locked) return;
    const text = (event.clipboardData?.getData("text") ?? "").replace(
      /\s/g,
      "",
    );
    const chars = text.split("").filter(isValidChar);
    if (chars.length === 0) return;

    dispatch("paste", { value: text });
    fillFromChars(index, chars);
  }

  function handleLegendClick() {
    focusNextEmptyInput();
  }

  /** @type {(event: FocusEvent) => void} */
  function handleFocus(event) {
    const index = inputs.indexOf(
      /** @type {HTMLInputElement} */ (event.target),
    );
    if (index !== -1) focusedIndex = index;

    if (skipSelectOnFocus) return;
    if (selectTextOnFocus) {
      /** @type {HTMLInputElement} */ (event.target).select();
    }
  }

  /**
   * Focus the first input segment.
   * @param {{ selectTextOnFocus?: boolean }} [options]
   * @returns {void}
   */
  export function focusFirstInput(options = {}) {
    focusInput(0, options);
  }

  /**
   * Focus the last input segment.
   * @param {{ selectTextOnFocus?: boolean }} [options]
   * @returns {void}
   */
  export function focusLastInput(options = {}) {
    focusInput(count - 1, options);
  }

  /**
   * Focus the first empty input segment, or the last if all are filled.
   * @param {{ selectTextOnFocus?: boolean }} [options]
   * @returns {void}
   */
  export function focusNextEmptyInput(options = {}) {
    const firstEmpty = code.findIndex((char) => !char);
    focusInput(firstEmpty === -1 ? count - 1 : firstEmpty, options);
  }

  /**
   * Focus the next input segment from the currently focused segment.
   * Does not wrap when the last segment is focused.
   * @param {{ selectTextOnFocus?: boolean }} [options]
   * @returns {void}
   */
  export function focusNext(options = {}) {
    let focusedInputIndex = inputs.indexOf(
      /** @type {HTMLInputElement} */ (document.activeElement),
    );
    if (focusedInputIndex === -1) focusedInputIndex = focusedIndex;
    if (focusedInputIndex === -1) {
      focusInput(0, options);
      return;
    }
    if (focusedInputIndex < count - 1) {
      focusInput(focusedInputIndex + 1, options);
    }
  }

  /**
   * Clear all segments programmatically.
   * By default, focus is not moved. Set `options.focus` to `true` to focus the first segment after clearing.
   * @param {{ focus?: boolean }} [options]
   * @returns {void}
   */
  export function clear(options = {}) {
    code = Array.from({ length: count }, () => "");
    dispatch("change", { value: "", code });
    if (options.focus === true) {
      focusInput(0);
    }
  }

  onMount(() => {
    mounted = true;
  });
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={ref}
  class:bx--form-item={true}
  class:bx--pin-code-input={true}
  class:bx--pin-code-input--readonly={readonly}
  class:bx--pin-code-input--fluid={isFluid}
  class:bx--pin-code-input--xs={effectiveSize === "xs"}
  {...wrapperProps}
>
  <fieldset
    use:formReset={handleFormReset}
    {form}
    class:bx--pin-code-input__fieldset={true}
    disabled={effectiveDisabled}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={joinDescribedBy(describedById, ariaDescribedBy)}
    aria-busy={loading || undefined}
  >
    {#if labelText || $$slots.labelChildren}
      <!-- A legend can't point at a field the way `<label for>` does, so a
           click focuses the next empty segment, as a label's would. It's not
           a tab stop: Tab already lands in the segments. -->
      <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
      <legend
        id={legendId}
        class:bx--label={true}
        class:bx--visually-hidden={hideLabel}
        class:bx--label--disabled={effectiveDisabled}
        class:bx--label--slotted={isFluid && $$slots.labelChildren}
        use:titleWhenTruncated={{ enabled: isFluid && !$$slots.labelChildren }}
        on:click={handleLegendClick}
      >
        <slot name="labelChildren">{labelText}</slot>
      </legend>
    {/if}
    {#if name}
      <input type="hidden" {name} {value} {form} />
    {/if}
    <div
      data-invalid={hasError || undefined}
      data-warn={hasWarn || undefined}
      class:bx--pin-code-input__fields={true}
      class:bx--pin-code-input__fields--invalid={hasError}
      class:bx--pin-code-input__fields--warning={hasWarn}
    >
      <div class:bx--pin-code-input__segments={true}>
        {#each segmentItems as item (item.kind === "segment" ? item.index : item.key)}
          {#if item.kind === "separator"}
            <span
              class:bx--pin-code-input__group-separator={true}
              aria-hidden="true">–</span
            >
          {:else}
            {@const index = item.index}
            {@const char = code[index]}
            <input
              bind:this={inputs[index]}
              use:preserveFocusSelection={selectTextOnFocus}
              type="text"
              inputmode={type === "numeric" ? "numeric" : "text"}
              autocomplete={index === 0 ? "one-time-code" : "off"}
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              maxlength="1"
              value={char}
              placeholder={segmentPlaceholder || undefined}
              id={index === 0 ? id : `${id}-${index}`}
              disabled={effectiveDisabled}
              readonly={readonly || loading}
              {required}
              {form}
              aria-readonly={readonly || loading || undefined}
              aria-label={segmentLabelText(index + 1, count, labelText, type)}
              aria-invalid={hasError || undefined}
              aria-errormessage={hasError && invalidText ? errorId : undefined}
              data-invalid={hasError || undefined}
              data-warn={hasWarn || undefined}
              class:bx--text-input={true}
              class:bx--pin-code-input__field={true}
              class:bx--pin-code-input__field--masked={mask}
              class:bx--pin-code-input__field--uppercase={uppercase}
              class:bx--text-input--invalid={hasError}
              class:bx--text-input--warning={hasWarn}
              class:bx--text-input--xs={effectiveSize === "xs"}
              class:bx--text-input--sm={effectiveSize === "sm"}
              class:bx--text-input--xl={effectiveSize === "xl"}
              on:input={(event) => handleInput(index, event)}
              on:keydown={(event) => handleKeydown(index, event)}
              on:paste={(event) => handlePaste(index, event)}
              on:focus={handleFocus}
            />
          {/if}
        {/each}
        {#if loading}
          <LoadingSpinner
            small
            description={loadingDescription}
            class={loadingClass}
          />
        {/if}
        {#if !isFluid}
          {#if hasError}
            <WarningFilled class="bx--pin-code-input__icon" />
          {:else if hasWarn}
            <WarningAltFilled
              class="bx--pin-code-input__icon bx--pin-code-input__icon--warning"
            />
          {/if}
        {/if}
      </div>
      {#if isFluid}
        <hr class:bx--pin-code-input__divider={true} />
        {#if hasError}
          <div class:bx--pin-code-input__message={true}>
            <WarningFilled class="bx--pin-code-input__icon" />
            {#if invalidText}
              <div class:bx--form-requirement={true} id={errorId} role="alert">
                {invalidText}
              </div>
            {/if}
          </div>
        {/if}
        {#if hasWarn}
          <div class:bx--pin-code-input__message={true}>
            <WarningAltFilled
              class="bx--pin-code-input__icon bx--pin-code-input__icon--warning"
            />
            {#if warnText}
              <div class:bx--form-requirement={true} id={warnId}>
                {warnText}
              </div>
            {/if}
          </div>
        {/if}
      {/if}
    </div>
    {#if !isFluid && !hasError && !hasWarn && helperText}
      <div
        id={helperId}
        class:bx--form__helper-text={true}
        class:bx--form__helper-text--disabled={effectiveDisabled}
      >
        {helperText}
      </div>
    {/if}
    {#if !isFluid && hasError && invalidText}
      <div class:bx--form-requirement={true} id={errorId} role="alert">
        {invalidText}
      </div>
    {/if}
    {#if !isFluid && hasWarn && warnText}
      <div class:bx--form-requirement={true} id={warnId}>{warnText}</div>
    {/if}
  </fieldset>
</div>
