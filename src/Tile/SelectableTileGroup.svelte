<script>
  /**
   * @restProps {fieldset}
   * @template {string} [T=string]
   * @event {T} select
   * @event {T} deselect
   * @event {T[]} change - Fires once per user toggle or range, after `select` and `deselect`, with every selected value.
   */

  /**
   * Specify the selected tile values.
   * @type {T[]}
   * @bindable writable
   */
  export let selected = [];

  /** Set to `true` to disable the tile group */
  export let disabled = false;

  /**
   * Specify a name attribute for the checkbox inputs.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate
   * the fieldset and checkbox inputs with. Overrides each tile's own `form`.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Specify the legend text.
   * Alternatively, use the named slot "legendChildren".
   * @example
   * ```svelte
   * <SelectableTileGroup>
   *   <span slot="legendChildren">Custom Legend</span>
   * </SelectableTileGroup>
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
  import { sameArrayItems } from "../utils/array-set-ops.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { rangeSlice } from "../utils/range-slice.js";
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

  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid,
    warn,
    disabled: effectiveDisabled,
  }));

  const dispatch = createEventDispatcher();
  /**
   * @type {import("svelte/store").Writable<T[]>}
   */
  const selectedValues = writable(selected);
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const groupName = writable(name);
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const groupForm = writable(form);
  /**
   * @type {import("svelte/store").Readable<string | undefined>}
   */
  const groupNameReadonly = readonly(groupName);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const groupDisabled = writable(disabled);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const groupInvalid = writable(false);
  $: groupInvalid.set(showInvalid);

  /** @type {HTMLFieldSetElement | null} */
  let fieldsetRef = null;

  /**
   * Anchor value for Shift+click/Shift+keyboard range selection: the last
   * tile toggled, with or without Shift. `null` until the first toggle, or
   * once resolved to a value that no longer maps to a tile in the group.
   * @type {T | null}
   */
  let rangeAnchorValue = null;

  /**
   * The group's own tile `<input>` elements in DOM order. Queried live from the
   * DOM (rather than tracked via registration order) because tiles can be
   * added, removed, or reordered dynamically, and registration order isn't
   * guaranteed to match DOM order afterward.
   * @type {() => HTMLInputElement[]}
   */
  function getOrderedInputs() {
    if (!fieldsetRef) return [];
    // Skip tiles that belong to a nested tile group (or radio tiles), whose
    // values aren't this group's to select.
    return Array.from(
      fieldsetRef.querySelectorAll('input[type="checkbox"].bx--tile-input'),
      (input) => /** @type {HTMLInputElement} */ (input),
    ).filter((input) => input.closest(".bx--tile-group") === fieldsetRef);
  }

  /**
   * Apply `isSelected` to every enabled tile between the anchor tile and
   * `value` (inclusive, DOM order). Returns the values whose membership
   * changed, in DOM order, or `null` if the anchor tile is no longer present
   * (for example, unmounted or filtered out elsewhere), so the caller can
   * fall back to a single toggle.
   * @type {(value: T, isSelected: boolean) => T[] | null}
   */
  function selectRange(value, isSelected) {
    const inputs = getOrderedInputs();
    const anchorIndex = inputs.findIndex(
      (input) => input.value === rangeAnchorValue,
    );
    const targetIndex = inputs.findIndex((input) => input.value === value);
    const range =
      targetIndex === -1 ? null : rangeSlice(inputs, anchorIndex, targetIndex);
    if (range === null) return null;

    const next = new Set($selectedValues);
    /** @type {T[]} */
    const changed = [];
    for (const input of range) {
      if (input.disabled) continue;
      const inputValue = /** @type {T} */ (input.value);
      if (isSelected && !next.has(inputValue)) {
        next.add(inputValue);
        changed.push(inputValue);
      } else if (!isSelected && next.has(inputValue)) {
        next.delete(inputValue);
        changed.push(inputValue);
      }
    }

    // Batch: one store update for the whole range instead of one per tile.
    if (changed.length > 0) {
      selectedValues.set([...next]);
    }

    return changed;
  }

  /**
   * @type {(data: { selected: boolean; value: T }) => void}
   */
  function add({ selected: isSelected, value }) {
    if (isSelected && !$selectedValues.includes(value)) {
      selectedValues.update((values) => [...values, value]);
    }
  }

  /**
   * @type {(value: T) => void}
   */
  function remove(value) {
    if ($selectedValues.includes(value)) {
      selectedValues.update((values) => values.filter((v) => v !== value));
    }
  }

  /**
   * @type {(data: { value: T; selected: boolean; shiftKey?: boolean }) => void}
   */
  function update({ value, selected: isSelected, shiftKey }) {
    const rangeChanged =
      shiftKey && rangeAnchorValue !== null
        ? selectRange(value, isSelected)
        : null;

    let changed = false;

    if (rangeChanged) {
      // One event per tile the range changed, so `select`/`deselect`
      // listeners see every value, not just the clicked tile's.
      for (const changedValue of rangeChanged) {
        dispatch(isSelected ? "select" : "deselect", changedValue);
      }
      changed = rangeChanged.length > 0;
    } else if (isSelected) {
      if (!$selectedValues.includes(value)) {
        selectedValues.update((values) => [...values, value]);
        dispatch("select", value);
        changed = true;
      }
    } else if ($selectedValues.includes(value)) {
      selectedValues.update((values) => values.filter((v) => v !== value));
      dispatch("deselect", value);
      changed = true;
    }

    rangeAnchorValue = value;

    if (changed) dispatch("change", get(selectedValues));
  }

  /**
   * How many mounted tiles use each value. Tiles that share a value share
   * one selection state, so selecting one selects them all.
   * @type {Map<T, number>}
   */
  const registeredValues = new Map();

  /** @type {Set<T>} */
  const warnedValues = new Set();

  /**
   * Count a tile's value and warn once if two tiles share it. The check
   * waits for the current update to finish: tiles in a non-keyed `{#each}`
   * swap values one at a time, so a duplicate can exist only mid-update.
   * Returns a function that releases the value.
   * @type {(value: T) => () => void}
   */
  function register(value) {
    const count = (registeredValues.get(value) ?? 0) + 1;
    registeredValues.set(value, count);
    if (count === 2 && !warnedValues.has(value)) {
      queueMicrotask(() => {
        if ((registeredValues.get(value) ?? 0) < 2 || warnedValues.has(value))
          return;
        warnedValues.add(value);
        console.warn(
          `[SelectableTileGroup.svelte] multiple tiles share the value "${value}", so they select together. Give each SelectableTile a unique \`value\`.`,
        );
      });
    }
    return () => {
      const remaining = (registeredValues.get(value) ?? 1) - 1;
      if (remaining > 0) registeredValues.set(value, remaining);
      else registeredValues.delete(value);
    };
  }

  /** True while Shift is held during a mousedown gesture inside the group; suppresses the browser's native Shift+click text-selection highlight spanning multiple tiles. */
  let shiftMouseActive = false;

  /** @type {import("svelte/store").Writable<"sm" | "md" | undefined>} */
  const groupSize = writable(size);
  $: groupSize.set(size);

  const ids = buildFieldIds(
    createIdScope($$restProps.id, "selectable-tile-group"),
  );

  setContext("carbon:SelectableTileGroup", {
    groupSize: readonly(groupSize),
    selectedValues,
    groupName: groupNameReadonly,
    groupForm: readonly(groupForm),
    groupDisabled: readonly(groupDisabled),
    groupInvalid: readonly(groupInvalid),
    add,
    remove,
    update,
    register,
  });

  // A copy of the values the store last held. `selected` mutated in place
  // (`selected.push(value); selected = selected`) is the store's own array,
  // so only its contents tell the change apart from the store's echo.
  /** @type {ReadonlyArray<T>} */
  let syncedValues = [...selected];

  $: {
    selected = $selectedValues;
    syncedValues = [...$selectedValues];
  }
  // Skip echoing the store's own array back into it: an object `set` always
  // notifies, which would re-run every tile's subscription per toggle.
  $: if (
    selected !== $selectedValues ||
    !sameArrayItems(selected, syncedValues)
  ) {
    selectedValues.set(selected);
  }
  $: groupName.set(name);
  $: groupForm.set(form);
  $: groupDisabled.set(disabled);
</script>

<fieldset
  bind:this={fieldsetRef}
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  {disabled}
  {form}
  data-invalid={showInvalid || undefined}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy}
  aria-describedby={joinDescribedBy(
    resolveStatusDescribedBy({
      showInvalid,
      showWarn,
      invalidText,
      warnText,
      helperText,
      ...ids,
    }),
    ariaDescribedBy,
  )}
  class:bx--tile-group={true}
  class:bx--tile-group--invalid={showInvalid}
  {...fieldsetProps}
  on:mousedown|capture={(event) => {
    shiftMouseActive = event.shiftKey;
  }}
  on:mouseup|capture={() => {
    shiftMouseActive = false;
  }}
  on:selectstart|capture={(event) => {
    if (shiftMouseActive) event.preventDefault();
  }}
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
    {invalidText}
    {warnText}
    {helperText}
    disabled={effectiveDisabled}
    {ids}
  />
</fieldset>
