<script>
  /**
   * Consumer `aria-label`, `aria-labelledby` and `aria-describedby` go to the input.
   * @restProps {div}
   * @event {null} save - Fires on the save button, or on blur/Enter with a changed value.
   * @event {null} cancel - Fires on the cancel button, or on blur/Escape with no real change.
   * @event {FocusEvent} blur - Forwarded after the auto-save/auto-cancel decision runs.
   */

  /**
   * Current value of the input.
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify a custom id for the input.
   * @type {string}
   */
  export let id = useId("inline-edit");

  /**
   * Screen-reader label for the input.
   * @type {string}
   */
  export let labelText;

  /**
   * Label for the edit button.
   * @type {string}
   */
  export let editLabel;

  /**
   * Label for the save button.
   * @type {string}
   */
  export let saveLabel;

  /**
   * Label for the cancel button.
   * @type {string}
   */
  export let cancelLabel;

  /** By default the edit button is shown on hover only. */
  export let editAlwaysVisible = false;

  /**
   * Set to `true` to have the input inherit the container's font settings.
   * `size` still clamps the input's vertical size.
   */
  export let inheritTypography = false;

  /** Set to `true` to indicate an invalid state. */
  export let invalid = false;

  /** Specify the invalid state text. */
  export let invalidText = "";

  /**
   * Specify the input placeholder text.
   * @type {string | undefined}
   */
  export let placeholder = undefined;

  /** Set to `true` to select the input's text when entering edit mode. */
  export let selectTextOnFocus = false;

  /**
   * Set to `true` to disable the field entirely: no edit affordance, not
   * focusable. Use `readonly` instead to keep the field visible and
   * focusable while explaining why it can't be edited.
   */
  export let disabled = false;

  /** Set to `true` to disable editing. */
  export let readonly = false;

  /**
   * Label for the "edit off" icon shown in readonly mode. Defaults to
   * `"Edit off"`.
   * @type {string | undefined}
   */
  export let readonlyLabel = undefined;

  /**
   * Toggletip text shown in readonly mode, explaining why the field can't
   * be edited. Defaults to `"This field is read-only and cannot be edited"`.
   * @type {string | undefined}
   */
  export let readonlyToggletipText = undefined;

  /**
   * Vertical size of the control: 24px (`"xs"`), 40px (`"sm"`), 48px (`"md"`)
   * or 64px (`"lg"`). In a DataTable cell, `"xs"` fits a `compact` row.
   * @type {"xs" | "sm" | "md" | "lg"}
   */
  export let size = "sm";

  /**
   * Obtain a reference to the outer HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import Toggletip from "../Toggletip/Toggletip.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinEdit from "../icons/Edit.svelte";
  import BuiltinEditOff from "../icons/EditOff.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";

  const {
    Checkmark = BuiltinCheckmark,
    Close = BuiltinClose,
    Edit = BuiltinEdit,
    EditOff = BuiltinEditOff,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();
  const errorId = `error-${id}`;

  // `draft` mirrors the input and `initialValue` is the baseline for
  // dirty checks. Both are local state, so neither depends on how the
  // parent's binding reacts: `bind:value={row.item}` on a DataTable slot
  // prop writes through to the row but never signals the change back,
  // so derived state that read `value` never saw an edit.
  let draft = value;
  let initialValue = value;
  let focused = false;
  // Until the parent has seen what was typed. A change to `value` before
  // then is its answer, such as a formatted text, and shows in the input.
  let writing = false;
  /** @type {null | HTMLDivElement} */
  let containerRef = null;
  /** @type {null | HTMLInputElement} */
  let inputRef = null;

  // Guards ported from Carbon React's EditInPlace: `escaping` suppresses the
  // blur handler's own auto-save/cancel when Escape/Enter already triggered
  // it explicitly (calling `.blur()` fires a synchronous, bubbling
  // `focusout`); `clickingWithin` tells the blur handler a toolbar button
  // was pressed, so it can tell "moved to an enabled button" (stay in edit
  // mode, let the button's own click handler act) apart from "moved to a
  // disabled button, then away" (exit edit mode).
  let escaping = false;
  let clickingWithin = false;

  // Matches TextInput's own showInvalid convention: disabled/readonly take
  // precedence over validation styling.
  $: showInvalid = invalid && !effectiveDisabled && !readonly;
  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));
  // Only `value` is a dependency: `focused` is read inside the function.
  $: syncFromValue(value);
  $: hasValueChanged = draft.trim() !== initialValue.trim();
  $: canSave = hasValueChanged && !showInvalid;
  $: canCancel = hasValueChanged;

  $: containerClass = [
    "bx--edit-in-place",
    `bx--edit-in-place--${size}`,
    focused && "bx--edit-in-place--focused",
    showInvalid && "bx--edit-in-place--invalid",
    inheritTypography && "bx--edit-in-place--inherit-type",
    readonly && "bx--edit-in-place--readonly",
    effectiveDisabled && "bx--edit-in-place--disabled",
  ]
    .filter(Boolean)
    .join(" ");

  /**
   * An outside change is the new baseline, and shows in the input unless
   * that would replace what somebody typed.
   * @param {string} nextValue
   */
  function syncFromValue(nextValue) {
    if (focused && writing) {
      draft = nextValue;
      return;
    }
    if (!focused || draft === initialValue) draft = nextValue;
    initialValue = nextValue;
  }

  /** @param {string} nextValue */
  async function setValue(nextValue) {
    writing = true;
    draft = nextValue;
    value = nextValue;
    await tick();
    writing = false;
  }

  /** @param {EventTarget | null | undefined} relatedTarget */
  function isTargetingChild(relatedTarget) {
    return (
      relatedTarget instanceof Node && containerRef?.contains(relatedTarget)
    );
  }

  /** @param {FocusEvent} event */
  function handleFocus(event) {
    if (!isTargetingChild(event?.relatedTarget)) {
      inputRef?.focus();
      if (selectTextOnFocus) inputRef?.select();
    }
    focused = true;
  }

  /** @param {boolean} exitEditMode */
  function handleSave(exitEditMode) {
    setValue(draft);
    initialValue = draft;
    dispatch("save");
    if (exitEditMode) {
      focused = false;
    } else {
      requestAnimationFrame(() => {
        inputRef?.focus();
      });
    }
  }

  /** @param {boolean} exitEditMode */
  function handleCancel(exitEditMode) {
    setValue(initialValue);
    dispatch("cancel");
    if (exitEditMode) {
      focused = false;
    } else {
      requestAnimationFrame(() => {
        inputRef?.focus();
        const length = inputRef?.value.length ?? 0;
        inputRef?.setSelectionRange(length, length);
      });
    }
  }

  /** @param {FocusEvent} event */
  function handleBlur(event) {
    const clickedWithin = clickingWithin;
    const targetingChild = isTargetingChild(event.relatedTarget);

    // Clicked an enabled toolbar button: let its own click handler act.
    if (clickedWithin && targetingChild) {
      clickingWithin = false;
      return;
    }
    // Clicked a disabled toolbar button, then focus left: fall through and exit.
    if (clickedWithin && !targetingChild) {
      clickingWithin = false;
    }
    // Tabbing to a toolbar button: allow it, don't exit edit mode.
    if (!clickedWithin && targetingChild) {
      return;
    }
    if (escaping) return;

    dispatch("blur", event);
    if (canSave) {
      handleSave(true);
    } else {
      handleCancel(true);
    }
  }

  function removeFocus() {
    inputRef?.blur();
    focused = false;
  }

  /** @param {KeyboardEvent} event */
  function handleKeyDown(event) {
    // Enter commits and Escape cancels an IME composition, not the edit.
    if (isImeComposition(event)) return;
    escaping = true;
    if (event.key === "Escape") {
      removeFocus();
      handleCancel(true);
    } else if (event.key === "Enter") {
      removeFocus();
      if (canSave) handleSave(false);
    }
    escaping = false;
  }

  /** @param {MouseEvent} event */
  function handleToolbarMouseDown(event) {
    const button = /** @type {HTMLElement} */ (event.target).closest("button");
    if (!button) return;

    clickingWithin = true;
    const isDisabled =
      button.hasAttribute("disabled") ||
      button.getAttribute("aria-disabled") === "true";
    if (isDisabled) {
      event.preventDefault();
    }
  }
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={ref}
  data-component-name="InlineEdit"
  {...rest}
>
  <div
    bind:this={containerRef}
    class={containerClass}
    on:focusin={handleFocus}
    on:focusout={handleBlur}
  >
    <input
      bind:this={inputRef}
      use:preserveFocusSelection={selectTextOnFocus && !effectiveDisabled}
      {id}
      type="text"
      class="bx--edit-in-place__text-input bx--text-input"
      {placeholder}
      value={draft}
      readonly={readonly || undefined}
      disabled={effectiveDisabled || undefined}
      on:input={(event) => setValue(event.currentTarget.value)}
      on:keydown={handleKeyDown}
      aria-label={ariaLabel ?? labelText}
      aria-labelledby={ariaLabelledBy}
      aria-invalid={showInvalid || undefined}
      aria-describedby={joinDescribedBy(
        showInvalid && errorId,
        ariaDescribedBy,
      )}
    />
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class="bx--edit-in-place__toolbar"
      on:mousedown={handleToolbarMouseDown}
    >
      {#if showInvalid}
        <WarningFilled size={16} class="bx--edit-in-place__warning-icon" />
      {/if}
      {#if effectiveDisabled}
        <!-- No edit affordance: the field is fully inert. -->
      {:else if readonly}
        <Toggletip
          icon={EditOff}
          iconDescription={readonlyLabel ?? "Edit off"}
          align="center"
          direction="top"
        >
          <p>
            {readonlyToggletipText ??
              "This field is read-only and cannot be edited"}
          </p>
        </Toggletip>
      {:else if focused}
        <Button
          kind="ghost"
          size="small"
          icon={Close}
          iconDescription={cancelLabel}
          tooltipPosition="top"
          disabled={!canCancel}
          class="bx--edit-in-place__btn bx--edit-in-place__btn-cancel"
          on:click={() => handleCancel(false)}
        />
        <Button
          kind="ghost"
          size="small"
          icon={Checkmark}
          iconDescription={saveLabel}
          tooltipPosition="top"
          disabled={!canSave}
          class="bx--edit-in-place__btn bx--edit-in-place__btn-save"
          on:click={() => handleSave(false)}
        />
      {:else}
        <Button
          kind="ghost"
          size="small"
          icon={Edit}
          iconDescription={editLabel}
          tooltipPosition="top"
          class="bx--edit-in-place__btn bx--edit-in-place__btn-edit {editAlwaysVisible
            ? 'bx--edit-in-place__btn-edit--always-visible'
            : ''}"
          on:click={handleFocus}
        />
      {/if}
    </div>
  </div>
  {#if showInvalid}
    <p role="alert" class:bx--edit-in-place__warning-text={true} id={errorId}>
      {invalidText}
    </p>
  {/if}
</div>
