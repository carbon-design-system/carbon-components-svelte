<script>
  /** @restProps {select} */

  /**
   * @template {string | number} [Value=string | number]
   * @event {Value} update The selected value.
   */

  /**
   * Specify the selected item value.
   * @type {Value | undefined}
   * @bindable writable
   */
  export let selected = undefined;

  /**
   * Set to `true` when the field stands for several objects whose values
   * differ. It shows `mixedText` in place of the value, submits nothing, and
   * `required` doesn't block it. Choosing an option
   * dispatches `update`, also for the one that is in `selected`.
   */
  export let mixed = false;

  /** Specify the text to show in the field while `mixed` */
  export let mixedText = "Mixed";

  /**
   * Set the size of the select input.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to use the inline variant */
  export let inline = false;

  /** Set to `true` to disable the select element */
  export let disabled = false;

  /** Set an id for the select element */
  export let id = useId("select");

  /**
   * Specify a name attribute for the select element.
   * @type {string | undefined}
   */
  export let name = undefined;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to not render a label */
  export let noLabel = false;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Obtain a reference to the select HTML element.
   * @bindable readonly
   * @type {null | HTMLSelectElement}
   */
  export let ref = null;

  /**
   * Set to `true` to mark the field as required. A wrapping `<form>` blocks
   * submission while an empty-valued option is selected, and the field shows
   * its invalid state with `requiredInvalidText` instead of the browser's
   * error bubble.
   */
  export let required = false;

  /**
   * Specify the invalid state text shown when a required select blocks
   * submission. Cleared once an option with a value is selected. `invalid`
   * and `invalidText` take precedence.
   */
  export let requiredInvalidText = "Select an option";

  /** Set to `true` for the select to be read-only */
  export let readonly = false;

  /**
   * Specify the assistive text announced to screen readers when read-only.
   * Exposed because VoiceOver does not announce `aria-readonly`.
   */
  export let readonlyText = "Read-only";

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   * Cannot be combined with the inline variant.
   */
  export let fluid = false;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { batchStoreUpdates } from "../utils/batch-store-updates.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const {
    ChevronDown = BuiltinChevronDown,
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
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable($$slots.decorator ? "active" : undefined);
  /**
   * `null` until an item sets the default value.
   * @type {import("svelte/store").Writable<string | number | null | undefined>}
   */
  const selectedValue = writable(selected);
  /** @type {import("svelte/store").Writable<string | null>} */
  const defaultSelectId = writable(null);
  /** @type {import("svelte/store").Writable<string | number | null>} */
  const defaultValue = writable(null);
  /**
   * The first item's old value, until the update that changed it is done.
   * @type {string | number | null}
   */
  let replacedDefault = null;
  /** @type {import("svelte/store").Writable<Record<string, string>>} */
  const itemTypesByValue = writable({});
  // Every `SelectItem` registers itself from its own script body during the
  // same synchronous mount pass; batch those updates into one flush instead
  // of notifying subscribers once per item.
  const batchedItemTypesUpdate = batchStoreUpdates(itemTypesByValue);

  /**
   * Use the first `SelectItem` value as the
   * default value if `selected` is `undefined`.
   * @type {(id: string, value: string | number) => void}
   */
  function setDefaultValue(id, value) {
    if ($defaultValue === null) {
      defaultSelectId.set(id);
      defaultValue.set(value);
    } else if ($defaultSelectId === id && value !== $defaultValue) {
      replacedDefault = $defaultValue;
      defaultValue.set(value);
    }

    batchedItemTypesUpdate((types) => ({
      ...types,
      [value]: typeof value,
    }));
  }

  /**
   * The value whose option is selected in the list, `null` while `mixed`.
   * @type {import("svelte/store").Writable<string | number | null | undefined>}
   */
  const listedValue = writable(mixed ? null : selected);

  setContext("carbon:Select", {
    selectedValue: listedValue,
    setDefaultValue,
    syncNativeSelectValue,
  });

  /**
   * Keep `mixedText` in the field when the form resets.
   * @param {HTMLOptionElement} node
   */
  function selectByDefault(node) {
    node.defaultSelected = true;
  }

  /** @param {Event} event */
  function handleChange(event) {
    const select = /** @type {HTMLSelectElement} */ (event.target);
    // A person can only pick a listed option. No option selected means a
    // script set a value the select doesn't list, so keep the current one.
    if (select.selectedIndex === -1) {
      syncNativeSelectValue();
      return;
    }

    /** @type {string | number} */
    let value = select.value;

    if ($itemTypesByValue[value] === "number") {
      value = Number(value);
    }

    selectedValue.set(value);
    if (mixed) {
      // `afterUpdate` reports only another value.
      if (value === selected) dispatch("update", value);
      syncNativeSelectValue();
    }
  }

  /** @type {(e: MouseEvent) => void} */
  function handleMousedown(event) {
    if (readonly) {
      event.preventDefault();
      /** @type {HTMLSelectElement} */ (event.currentTarget).focus();
    }
  }

  /** @type {(e: KeyboardEvent) => void} */
  function handleKeydown(event) {
    // A closed select changes value on arrows, Space, Home/End, and
    // typeahead letters, so block every key but focus movement. Ctrl/Cmd
    // shortcuts (copy, find, reload) never change the value.
    if (
      readonly &&
      event.key !== "Tab" &&
      event.key !== "Shift" &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
    }
  }

  /** @type {string | number | null | undefined} */
  let prevSelected = null;

  afterUpdate(() => {
    if (replacedDefault !== null) {
      const replaced = replacedDefault;
      replacedDefault = null;
      // The first item moved on, so a selection that was on it follows,
      // unless another item has that value now.
      if ($selectedValue === replaced && !hasOption(replaced)) {
        selectedValue.set($defaultValue);
      }
    }

    if (selected !== $selectedValue) {
      const isInitialRender = prevSelected === null;
      selected = /** @type {Value | undefined} */ ($selectedValue);
      if (!isInitialRender) {
        dispatch("update", $selectedValue);
      }
    }

    prevSelected = selected;
  });

  /** @param {string | number} value */
  function hasOption(value) {
    return Array.from(ref?.options ?? []).some(
      (option) => option.value === String(value),
    );
  }

  // Options mounted after selected is set do not update the native value.
  // selectedIndex -1 comes back as value "", indistinguishable from an
  // empty-valued option being selected, so it must be re-asserted explicitly.
  function syncNativeSelectValue() {
    tick().then(() => {
      if (!ref) return;
      if (mixed) {
        ref.selectedIndex = 0;
        return;
      }
      const nextValue = $selectedValue == null ? "" : String($selectedValue);
      if (ref.selectedIndex === -1 || ref.value !== nextValue) {
        ref.value = nextValue;
      }
    });
  }

  $: ({ errorId, warnId, helperId, readonlyId } = buildFieldIds(id));
  $: {
    selectedValue.set(selected ?? $defaultValue);
    syncNativeSelectValue();
  }
  // Under the statement that sets `selectedValue`: Svelte 3 and 4 don't run
  // the ones above it again.
  $: listedValue.set(mixed ? null : $selectedValue);
  $: if (!mixed) syncNativeSelectValue();
  /** Set when the select, required and empty, blocked form submission. */
  let requiredError = false;
  $: if (
    !required ||
    mixed ||
    ($selectedValue != null && $selectedValue !== "")
  ) {
    requiredError = false;
  }
  $: shownInvalidText =
    requiredError && !invalid ? requiredInvalidText : invalidText;
  // Invalid/warn states are suppressed when the select is disabled or read-only.
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || requiredError,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: isFluid = !inline && (fluid || !!formContext?.isFluid);
  $: statusDescribedById = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    invalidText: shownInvalidText,
    warnText,
    helperText,
    isFluid,
    errorId,
    warnId,
    helperId,
  });
  $: describedById = joinDescribedBy(
    readonly ? readonlyId : null,
    statusDescribedById,
  );

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the select. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  class:bx--form-item={true}
  class:bx--select--fluid={isFluid}
  class:bx--select__form-item--inline={inline}
  class={rootClass ?? ""}
  style={rootStyle}
>
  <div
    class:bx--select={true}
    class:bx--select--inline={inline}
    class:bx--select--invalid={showInvalid}
    class:bx--select--disabled={effectiveDisabled}
    class:bx--select--warning={showWarn}
    class:bx--select--readonly={readonly}
  >
    {#if !noLabel && (labelText || $$slots.labelChildren)}
      <label
        for={id}
        class:bx--label={true}
        class:bx--visually-hidden={hideLabel}
        class:bx--label--disabled={effectiveDisabled}
        class:bx--label--slotted={isFluid && $$slots.labelChildren}
        use:titleWhenTruncated={{ enabled: isFluid && !$$slots.labelChildren }}
      >
        <slot name="labelChildren">{labelText}</slot>
      </label>
    {/if}
    {#if inline}
      <div class:bx--select-input--inline__wrapper={true}>
        <div
          class:bx--select-input__wrapper={true}
          class:bx--select-input__wrapper--ai-label={$aiLabelState === "active"}
          data-invalid={showInvalid || undefined}
        >
          <select
            bind:this={ref}
            aria-invalid={showInvalid ? "true" : undefined}
            aria-readonly={readonly ? "true" : undefined}
            disabled={effectiveDisabled || undefined}
            required={(required && !mixed) || undefined}
            use:requiredInvalid={{
              enabled: required,
              onChange: (missing) => (requiredError = missing),
            }}
            {id}
            name={mixed ? undefined : name}
            class:bx--select-input={true}
            class:bx--select-input--mixed={mixed && !effectiveDisabled}
            class:bx--select-input--xs={effectiveSize === "xs"}
            class:bx--select-input--sm={effectiveSize === "sm"}
            class:bx--select-input--xl={effectiveSize === "xl"}
            {...controlProps}
            aria-describedby={joinDescribedBy(
              describedById,
              $$restProps["aria-describedby"],
            )}
            on:change={handleChange}
            on:change
            on:input
            on:focus
            on:blur
            on:mousedown={handleMousedown}
            on:keydown={handleKeydown}
          >
            {#if mixed}
              <option use:selectByDefault value="" disabled hidden selected
                >{mixedText}</option
              >
            {/if}
            <slot />
          </select>
          <ChevronDown class="bx--select__arrow" />
          {#if $$slots.decorator}
            <Decorator
              class="bx--field-decorator bx--select__inner-wrapper--decorator"
              size={effectiveSize}
              state={aiLabelState}
            >
              <slot name="decorator" />
            </Decorator>
          {/if}
          {#if showInvalid}
            <WarningFilled class="bx--select__invalid-icon" />
          {/if}
          {#if showWarn}
            <WarningAltFilled
              class="bx--select__invalid-icon bx--select__invalid-icon--warning"
            />
          {/if}
        </div>
        {#if readonly}
          <span id={readonlyId} class:bx--visually-hidden={true}
            >{readonlyText}</span
          >
        {/if}
        {#if showInvalid && shownInvalidText}
          <div class:bx--form-requirement={true} id={errorId} role="alert">
            {shownInvalidText}
          </div>
        {/if}
        {#if showWarn && warnText}
          <div class:bx--form-requirement={true} id={warnId}>
            {warnText}
          </div>
        {/if}
        <!-- Under the field, where the messages it alternates with go. -->
        {#if helperText && !showInvalid && !showWarn}
          <div
            id={helperId}
            class:bx--form__helper-text={true}
            class:bx--form__helper-text--disabled={effectiveDisabled}
          >
            {helperText}
          </div>
        {/if}
      </div>
    {/if}
    {#if !inline}
      <div
        class:bx--select-input__wrapper={true}
        class:bx--select-input__wrapper--ai-label={$aiLabelState === "active"}
        data-invalid={showInvalid || undefined}
      >
        <select
          bind:this={ref}
          {id}
          name={mixed ? undefined : name}
          disabled={effectiveDisabled || undefined}
          required={(required && !mixed) || undefined}
          use:requiredInvalid={{
            enabled: required,
            onChange: (missing) => (requiredError = missing),
          }}
          aria-invalid={showInvalid ? "true" : undefined}
          aria-readonly={readonly ? "true" : undefined}
          class:bx--select-input={true}
          class:bx--select-input--mixed={mixed && !effectiveDisabled}
          class:bx--select-input--xs={effectiveSize === "xs"}
          class:bx--select-input--sm={effectiveSize === "sm"}
          class:bx--select-input--xl={effectiveSize === "xl"}
          {...controlProps}
          aria-describedby={joinDescribedBy(
            describedById,
            $$restProps["aria-describedby"],
          )}
          on:change={handleChange}
          on:change
          on:input
          on:focus
          on:blur
          on:mousedown={handleMousedown}
          on:keydown={handleKeydown}
        >
          {#if mixed}
            <option use:selectByDefault value="" disabled hidden selected
              >{mixedText}</option
            >
          {/if}
          <slot />
        </select>
        <ChevronDown class="bx--select__arrow" />
        {#if $$slots.decorator}
          <Decorator
            class="bx--field-decorator bx--select__inner-wrapper--decorator"
            size={effectiveSize}
            state={aiLabelState}
          >
            <slot name="decorator" />
          </Decorator>
        {/if}
        {#if showInvalid}
          <WarningFilled class="bx--select__invalid-icon" />
        {/if}
        {#if showWarn}
          <WarningAltFilled
            class="bx--select__invalid-icon bx--select__invalid-icon--warning"
          />
        {/if}
        {#if isFluid}
          <hr class:bx--select__divider={true} />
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
      {#if readonly}
        <span id={readonlyId} class:bx--visually-hidden={true}
          >{readonlyText}</span
        >
      {/if}
      {#if !isFluid && helperText && !showInvalid && !showWarn}
        <div
          id={helperId}
          class:bx--form__helper-text={true}
          class:bx--form__helper-text--disabled={effectiveDisabled}
        >
          {helperText}
        </div>
      {/if}
      {#if !isFluid && showInvalid && shownInvalidText}
        <div id={errorId} class:bx--form-requirement={true} role="alert">
          {shownInvalidText}
        </div>
      {/if}
      {#if !isFluid && showWarn && warnText}
        <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
      {/if}
    {/if}
  </div>
</div>
