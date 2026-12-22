<script>
  /**
   * @restProps {fieldset}
   * @template {string} [T=string]
   * @event {T} select
   */

  /**
   * Specify the selected tile value.
   * Follows the field after a reset — becomes the value of whichever tile
   * is checked in the DOM, or `undefined`.
   * @type {T | undefined}
   * @bindable writable
   */
  export let selected = undefined;

  /** Set to `true` to disable the tile group */
  export let disabled = false;

  /**
   * Set to `true` to require the selection of a radio button. A wrapping
   * `<form>` blocks submission while none is selected, and the group shows
   * its invalid state with `requiredInvalidText` instead of the browser's
   * error bubble.
   * @type {boolean | undefined}
   */
  export let required = undefined;

  /**
   * Specify the invalid state text shown when a required group blocks
   * submission. Cleared once a tile is selected. `invalid` and
   * `invalidText` take precedence.
   */
  export let requiredInvalidText = "Select an option";

  /**
   * Specify a name attribute for the radio button inputs.
   * Overrides each tile's own `name`. When neither is set, the tiles share
   * a generated id so they form one radio group; set a name explicitly when
   * form submission matters.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate
   * the fieldset and radio tile inputs with. Overrides each tile's own `form`.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Specify the legend text.
   * Alternatively, use the named slot "legendChildren".
   * @example
   * ```svelte
   * <TileGroup>
   *   <span slot="legendChildren">Custom Legend</span>
   * </TileGroup>
   * ```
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

  /**
   * Set the size of every tile in the group: `"sm"` for compact tiles,
   * such as rows in a list of choices.
   * @type {"sm" | "md" | undefined}
   */
  export let size = undefined;

  import { createEventDispatcher, setContext } from "svelte";
  import { get, readonly, writable } from "svelte/store";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import TileGroupMessage from "./TileGroupMessage.svelte";

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: fieldsetProps,
  } = splitAriaNaming($$restProps));

  const dispatch = createEventDispatcher();
  /** @type {HTMLFieldSetElement | undefined} */
  let fieldsetRef;
  /**
   * @type {import("svelte/store").Writable<T | undefined>}
   */
  const selectedValue = writable(selected);
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const groupName = writable(name || undefined);
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const groupForm = writable(form);
  // Unnamed radios are separate controls, so arrow keys would not move
  // between tiles. Tiles with no name of their own share this one when the
  // group has no `name` either.
  /** @type {string} */
  const fallbackName = createIdScope($$restProps.id, "tile-group");
  /**
   * @type {import("svelte/store").Writable<boolean | undefined>}
   */
  const groupRequired = writable(required);
  /**
   * @type {import("svelte/store").Readable<string | undefined>}
   */
  const groupNameReadonly = readonly(groupName);
  /**
   * @type {import("svelte/store").Readable<boolean | undefined>}
   */
  const groupRequiredReadonly = readonly(groupRequired);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const groupDisabled = writable(disabled);
  /**
   * @type {import("svelte/store").Readable<boolean>}
   */
  const groupDisabledReadonly = readonly(groupDisabled);

  /**
   * How many mounted tiles carry each value.
   * @type {Map<T, number>}
   */
  const mountedValues = new Map();

  /**
   * @type {(data: { checked: boolean; value: T }) => void}
   */
  function add({ checked, value }) {
    mountedValues.set(value, (mountedValues.get(value) ?? 0) + 1);
    if (checked) {
      selectedValue.set(value);
    }
  }

  /**
   * @type {(value: T) => void}
   */
  function remove(value) {
    const count = (mountedValues.get(value) ?? 0) - 1;
    if (count > 0) mountedValues.set(value, count);
    else mountedValues.delete(value);
    // An `{#if}` swap or re-render destroys a tile before mounting its
    // replacement, so wait for the flush before deciding the value is gone.
    // Then drop a selection no radio carries anymore, as the browser does.
    queueMicrotask(() => {
      if (!mountedValues.has(value) && get(selectedValue) === value) {
        selectedValue.set(undefined);
      }
    });
  }

  /**
   * @type {(value: T) => void}
   */
  function update(value) {
    selectedValue.set(value);
    dispatch("select", value);
  }

  function handleFormReset() {
    if (!fieldsetRef) return;
    // formReset is task-deferred, so the browser has already restored every
    // tile's radio to its own default: checked when the markup carried a
    // `checked` attribute (server-rendered), unchecked otherwise. Read the
    // winner back, or none. `selectedValue.set` alone reaches `selected` via
    // the existing `$: selected = $selectedValue;` — do not call `update()`,
    // which also dispatches `select`; a reset fires no events. The input
    // holds a string, so map it back to the tile's own value; a checked radio
    // that's no tile's leaves none selected.
    const checkedInput = /** @type {HTMLInputElement | null} */ (
      fieldsetRef.querySelector('input[type="radio"]:checked')
    );
    selectedValue.set(
      checkedInput
        ? [...mountedValues.keys()].find(
            (value) => String(value) === checkedInput.value,
          )
        : undefined,
    );
  }

  /** @type {import("svelte/store").Writable<"sm" | "md" | undefined>} */
  const groupSize = writable(size);
  $: groupSize.set(size);

  setContext("carbon:TileGroup", {
    groupSize: readonly(groupSize),
    selectedValue,
    groupName: groupNameReadonly,
    groupForm: readonly(groupForm),
    fallbackName,
    groupRequired: groupRequiredReadonly,
    groupDisabled: groupDisabledReadonly,
    add,
    remove,
    update,
  });

  const ids = buildFieldIds(fallbackName);
  /** Set when the group, required and empty, blocked form submission. */
  let requiredError = false;
  $: if (!required || $selectedValue != null) requiredError = false;
  $: shownInvalidText =
    requiredError && !invalid ? requiredInvalidText : invalidText;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || requiredError,
    warn,
    disabled: effectiveDisabled,
  }));

  $: selected = $selectedValue;
  $: selectedValue.set(selected);
  $: groupName.set(name || undefined);
  $: groupForm.set(form);
  $: groupRequired.set(required);
  $: groupDisabled.set(disabled);
</script>

<fieldset
  bind:this={fieldsetRef}
  use:formReset={handleFormReset}
  use:requiredInvalid={{
    enabled: !!required,
    onChange: (missing) => (requiredError = missing),
  }}
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  {disabled}
  {form}
  role="radiogroup"
  aria-invalid={showInvalid ? "true" : undefined}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy}
  aria-describedby={joinDescribedBy(
    resolveStatusDescribedBy({
      showInvalid,
      showWarn,
      invalidText: shownInvalidText,
      warnText,
      helperText,
      ...ids,
    }),
    ariaDescribedBy,
  )}
  class:bx--tile-group={true}
  class:bx--tile-group--invalid={showInvalid}
  {...fieldsetProps}
>
  {#if legendText || $$slots.legendChildren}
    <legend class:bx--label={true} class:bx--visually-hidden={hideLegend}>
      <slot name="legendChildren">{legendText}</slot>
    </legend>
  {/if}
  <div><slot /></div>
  <TileGroupMessage
    {showInvalid}
    {showWarn}
    invalidText={shownInvalidText}
    {warnText}
    {helperText}
    disabled={effectiveDisabled}
    {ids}
  />
</fieldset>
