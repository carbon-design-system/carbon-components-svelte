<script>
  /**
   * @restProps {div}
   * @event {number} change - Dispatched when the user picks another rating.
   * @slot {{ value: number }} - Text beside the stars, such as a word for the rating or a review count. `value` previews a hovered star.
   * @slot {{}} legendChildren
   */

  /**
   * Specify the rating, from `0` (not rated) to `max`.
   * A `readonly` rating can be fractional, such as `4.5`.
   * @bindable writable
   */
  export let value = 0;

  /** Specify the number of stars */
  export let max = 5;

  /**
   * Specify the legend text.
   * Alternatively, use the named slot "legendChildren".
   */
  export let legendText = "";

  /** Set to `true` to visually hide the legend */
  export let hideLegend = false;

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Set to `true` to disable the rating */
  export let disabled = false;

  /**
   * Set to `true` to require a rating. A wrapping `<form>` blocks
   * submission while there is none, and the rating shows its invalid state
   * with `requiredInvalidText` instead of the browser's error bubble.
   * @type {boolean | undefined}
   */
  export let required = undefined;

  /**
   * Specify the invalid state text shown when a required rating blocks
   * submission. Cleared once a star is chosen. `invalid` and
   * `invalidText` take precedence.
   */
  export let requiredInvalidText = "Select a rating";

  /**
   * Set to `true` to display the rating instead of asking for one, such as
   * a product's average. Unlike `readonly` on other fields, a read-only
   * rating is an image named by the legend and the value: it isn't
   * focusable or submitted with a form, and it fills partial stars.
   */
  export let readonly = false;

  /**
   * Set to `true` so clicking the current rating clears it.
   */
  export let allowDeselect = false;

  /**
   * Set the size of the stars: 16, 24 or 32 pixels.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the text that names a rating, read by screen readers for each
   * star and for a read-only rating.
   * @type {(value: number, max: number) => string}
   */
  export let valueText = (value, max) => `${value} out of ${max} stars`;

  /**
   * Specify a name attribute for the radio inputs, for form submission.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate
   * the radio inputs with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Set an id for the container div element. The legend, messages and
   * radio inputs derive their ids from it.
   */
  export let id = useId("star-rating");

  import { createEventDispatcher } from "svelte";
  import BuiltinStar from "../icons/Star.svelte";
  import BuiltinStarFilled from "../icons/StarFilled.svelte";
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
  import { requiredInvalid } from "../utils/required-invalid.js";

  const {
    Star = BuiltinStar,
    StarFilled = BuiltinStarFilled,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();

  /** The star under the pointer, which previews that rating. */
  let hovered = 0;
  /** @type {null | HTMLFieldSetElement} */
  let fieldsetRef = null;

  $: stars = Array.from({ length: max }, (_, index) => index + 1);
  // A disabled rating takes no pointerleave, so drop the preview now.
  $: if (effectiveDisabled || readonly) hovered = 0;
  $: shown = hovered || value;
  /** Set when the rating, required and empty, blocked form submission. */
  let requiredError = false;
  $: if (!required || value > 0) requiredError = false;
  $: shownInvalidText =
    requiredError && !invalid ? requiredInvalidText : invalidText;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || requiredError,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  $: legendId = `legend-${id}`;
  $: valueId = `value-${id}`;
  $: hasLegend = !!(legendText || $$slots.legendChildren);
  // Naming and description go on the radio group, or the read-only image,
  // not on the wrapper that takes the rest props.
  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));
  $: describedBy = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    invalidText: shownInvalidText,
    warnText,
    helperText,
    errorId,
    warnId,
    helperId,
  });

  /**
   * @param {number} star
   * @param {number} rating
   */
  function fillOf(star, rating) {
    return Math.min(1, Math.max(0, rating - (star - 1)));
  }

  /** @param {number} next */
  function select(next) {
    // A chosen rating replaces any hover preview, so the stars show it.
    hovered = 0;
    if (next === value) return;
    value = next;
    dispatch("change", value);
  }

  function handleFormReset() {
    const checked = fieldsetRef?.querySelector("input:checked");
    select(checked instanceof HTMLInputElement ? Number(checked.value) : 0);
  }
</script>

{#if readonly}
  <div
    class:bx--form-item={true}
    class:bx--form-item--fit={true}
    class:bx--star-rating={true}
    class:bx--star-rating--readonly={true}
    class:bx--star-rating--sm={size === "sm"}
    class:bx--star-rating--lg={size === "lg"}
    {id}
    {...rest}
  >
    {#if hasLegend}
      <span
        id={legendId}
        class:bx--label={true}
        class:bx--visually-hidden={hideLegend}
      >
        <slot name="legendChildren">{legendText}</slot>
      </span>
    {/if}
    <div class:bx--star-rating__row={true}>
      <!-- Named by the legend and the value, as "Average rating 4.5 out of
           5 stars", so the rating says what it rates. -->
      <div
        role="img"
        aria-label={ariaLabel ??
          (hasLegend ? undefined : valueText(value, max))}
        aria-labelledby={ariaLabelledBy ??
          (ariaLabel || !hasLegend ? undefined : `${legendId} ${valueId}`)}
        aria-describedby={joinDescribedBy(
          helperText ? helperId : undefined,
          ariaDescribedBy,
        )}
        class:bx--star-rating__stars={true}
      >
        {#each stars as star (star)}
          <span
            class:bx--star-rating__star={true}
            style:--ccs-star-rating-fill={fillOf(star, shown)}
          >
            <Star class="bx--star-rating__icon" />
            <StarFilled class="bx--star-rating__icon bx--star-rating__fill" />
          </span>
        {/each}
      </div>
      <span id={valueId} hidden>{valueText(value, max)}</span>
      {#if $$slots.default}
        <span class:bx--star-rating__text={true}><slot value={shown} /></span>
      {/if}
    </div>
    {#if helperText}
      <div id={helperId} class:bx--form__helper-text={true}>{helperText}</div>
    {/if}
  </div>
{:else}
  <div
    class:bx--form-item={true}
    class:bx--form-item--fit={true}
    class:bx--star-rating={true}
    class:bx--star-rating--sm={size === "sm"}
    class:bx--star-rating--lg={size === "lg"}
    class:bx--star-rating--disabled={effectiveDisabled}
    {id}
    {...rest}
  >
    <fieldset
      use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
      bind:this={fieldsetRef}
      use:formReset={handleFormReset}
      use:requiredInvalid={{
        enabled: !!required,
        onChange: (missing) => (requiredError = missing),
      }}
      {form}
      role="radiogroup"
      class:bx--star-rating__fieldset={true}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={joinDescribedBy(describedBy, ariaDescribedBy)}
      aria-invalid={showInvalid || undefined}
      data-invalid={showInvalid || undefined}
      disabled={effectiveDisabled}
    >
      {#if hasLegend}
        <legend
          id={legendId}
          class:bx--label={true}
          class:bx--label--disabled={effectiveDisabled}
          class:bx--visually-hidden={hideLegend}
        >
          <slot name="legendChildren">{legendText}</slot>
        </legend>
      {/if}
      <div class:bx--star-rating__row={true}>
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          class:bx--star-rating__stars={true}
          on:pointerleave={() => (hovered = 0)}
        >
          {#each stars as star (star)}
            <label
              class:bx--star-rating__star={true}
              class:bx--star-rating__star--on={star <= shown}
              on:pointerenter={(event) => {
                // Only a mouse previews: a touch has no leave to clear it.
                if (!effectiveDisabled && event.pointerType === "mouse")
                  hovered = star;
              }}
            >
              <input
                type="radio"
                id="{id}-{star}"
                class:bx--star-rating__input={true}
                name={name ?? `star-rating-${id}`}
                value={star}
                checked={value === star}
                {required}
                disabled={effectiveDisabled}
                {form}
                on:click={() => {
                  // A radio fires no change when it is already checked.
                  if (allowDeselect && value === star) select(0);
                }}
                on:change={() => select(star)}
              />
              <span class:bx--visually-hidden={true}
                >{valueText(star, max)}</span
              >
              {#if star <= shown}
                <StarFilled class="bx--star-rating__icon" />
              {:else}
                <Star class="bx--star-rating__icon" />
              {/if}
            </label>
          {/each}
        </div>
        {#if $$slots.default}
          <span class:bx--star-rating__text={true}><slot value={shown} /></span>
        {/if}
      </div>
      {#if showInvalid}
        <div class:bx--star-rating__validation-msg={true}>
          <WarningFilled class="bx--star-rating__invalid-icon" />
          {#if shownInvalidText}
            <div
              id={errorId}
              role="alert"
              class:bx--form-requirement={true}
              class:bx--form-requirement--invalid={true}
            >
              {shownInvalidText}
            </div>
          {/if}
        </div>
      {:else if showWarn}
        <div class:bx--star-rating__validation-msg={true}>
          <WarningAltFilled
            class="bx--star-rating__invalid-icon bx--star-rating__invalid-icon--warning"
          />
          {#if warnText}
            <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
          {/if}
        </div>
      {/if}
    </fieldset>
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
