<script>
  /**
   * @restProps {div}
   * @event {{ toggled: boolean; }} toggle - Dispatched when the user flips the toggle.
   */

  /**
   * Specify the toggle size.
   * Also accepts Carbon v11's `"md"` (`"default"`).
   * @type {"default" | "sm" | "md"}
   */
  export let size = "default";

  /**
   * Set to `true` to toggle the checkbox input.
   * Follows the switch when the owning form resets.
   * @bindable writable
   */
  export let toggled = false;

  /** Set to `true` to disable checkbox input */
  export let disabled = false;

  /** Specify the label for the untoggled state */
  export let labelA = "Off";

  /** Specify the label for the toggled state */
  export let labelB = "On";

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Set where the label text sits.
   * - `"top"`: above the switch, with the state text beside the switch
   * - `"end"`: beside the switch, at its inline end, in place of the state
   *   text, as Carbon v11 does with `hideLabel`. For settings rows and
   *   toolbars.
   * @type {"top" | "end"}
   */
  export let labelPosition = "top";

  /** Set an id for the input element */
  export let id = useId("toggle");

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Specify the assistive text announced to screen readers when read-only.
   * Exposed because VoiceOver does not announce `aria-readonly`.
   */
  export let readonlyText = "Read-only";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Specify the helper text, shown under the switch */
  export let helperText = "";

  /**
   * Specify a name attribute for the checkbox input.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate
   * the checkbox with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Specify the value submitted with the form while toggled.
   * @type {string}
   */
  export let value = "on";

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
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

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  $: labelAtEnd = labelPosition === "end";

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();

  // A form reset restores the switch without a change event. Read the DOM
  // back, like the other form controls do. A read-only switch keeps its
  // state, so put the switch back instead of following the browser's
  // native-reset default.
  function handleFormReset() {
    if (!ref) return;
    if (readonly) {
      ref.checked = toggled;
      return;
    }
    toggled = ref.checked;
  }

  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: ({ helperId, errorId, readonlyId, warnId } = buildFieldIds(id));

  // Naming and description belong on the switch, not the wrapper.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  class:bx--form-item={true}
  class:bx--form-item--fit={true}
  class:bx--toggle--readonly={readonly}
  class:bx--toggle--invalid={showInvalid}
  class:bx--toggle--warning={showWarn}
  style:user-select="none"
  {...wrapperProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <input
    bind:this={ref}
    use:formReset={handleFormReset}
    role="switch"
    type="checkbox"
    class:bx--toggle-input={true}
    class:bx--toggle-input--small={size === "sm"}
    checked={toggled}
    aria-readonly={readonly || undefined}
    aria-invalid={showInvalid || undefined}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={joinDescribedBy(
      readonly ? readonlyId : null,
      resolveStatusDescribedBy({
        showInvalid,
        showWarn,
        helperText,
        invalidText,
        warnText,
        errorId,
        warnId,
        helperId,
      }),
      ariaDescribedBy,
    )}
    on:click={(event) => {
      if (readonly) event.preventDefault();
    }}
    on:change={(event) => {
      if (readonly) return;
      // Read the input, not the Svelte state: the two disagree after a form
      // reset, and inverting stale state would undo the click.
      toggled = event.currentTarget.checked;
      dispatch("toggle", { toggled });
    }}
    on:change
    on:keydown={(event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        // A held key repeats keydown; toggle once per press.
        if (!readonly && !event.repeat) ref?.click();
      }
    }}
    on:keyup
    on:focus
    on:blur
    disabled={effectiveDisabled}
    {id}
    {name}
    {form}
    {value}
  />
  <label
    aria-label={labelText || $$slots.labelChildren || ariaLabel !== undefined
      ? undefined
      : "Toggle"}
    for={id}
    class:bx--toggle-input__label={true}
    class:bx--toggle-input__label--end={labelAtEnd}
  >
    {#if labelText || $$slots.labelChildren}
      <span class:bx--visually-hidden={hideLabel}>
        <slot name="labelChildren">{labelText}</slot>
      </span>
    {/if}
    <span
      class:bx--toggle__switch={true}
      style:margin-top={hideLabel || labelAtEnd ? 0 : undefined}
    >
      <!-- The state text is in flow: with none, render no spans, or their
        margin would widen an otherwise bare switch. A label at the end takes
        its place. -->
      {#if !labelAtEnd && (labelA || labelB || $$slots.labelA || $$slots.labelB)}
        <span aria-hidden="true" class:bx--toggle__text--off={true}>
          <slot name="labelA">{labelA}</slot>
        </span>
        <span aria-hidden="true" class:bx--toggle__text--on={true}>
          <slot name="labelB">{labelB}</slot>
        </span>
      {/if}
    </span>
  </label>
  {#if readonly}
    <span id={readonlyId} class:bx--visually-hidden={true}>{readonlyText}</span>
  {/if}
  <div class:bx--toggle__validation-msg={true}>
    {#if showInvalid}
      <WarningFilled class="bx--toggle__invalid-icon" />
      {#if invalidText}
        <div id={errorId} class:bx--form-requirement={true} role="alert">
          {invalidText}
        </div>
      {/if}
    {:else if showWarn}
      <WarningAltFilled
        class="bx--toggle__invalid-icon bx--toggle__invalid-icon--warning"
      />
      {#if warnText}
        <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
      {/if}
    {/if}
  </div>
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
