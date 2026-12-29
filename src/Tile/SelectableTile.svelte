<script>
  /**
   * @restProps {label}
   * @event {string} "select" - Dispatched when the user selects the tile, with its `id`. In a `SelectableTileGroup`, the group dispatches instead.
   * @event {string} "deselect" - Dispatched when the user deselects the tile, with its `id`. In a `SelectableTileGroup`, the group dispatches instead.
   */

  /**
   * @template {string} [Value=string]
   */

  /**
   * Set to `true` to select the tile.
   * @bindable writable
   */
  export let selected = false;

  /**
   * Set the size: `"sm"` for a compact tile, such as a row in a list of
   * choices, with less padding, no minimum height, and the checkbox
   * pulled in. Defaults to the size of a parent tile group.
   * @type {"sm" | "md" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable the tile */
  export let disabled = false;

  /** Set to `true` to stretch the tile to fill the height of its container */
  export let fullHeight = false;

  /**
   * Set to `true` to round the tile's corners when it has a `decorator`,
   * such as an `AILabel`. Carbon reserves rounded tiles for AI content.
   */
  export let rounded = false;

  /**
   * Specify the title of the selectable tile.
   * @type {string | undefined}
   */
  export let title = undefined;

  /**
   * Specify the value of the selectable tile.
   * @type {Value}
   */
  export let value = /** @type {Value} */ ("value");

  /**
   * Specify the tabindex
   * @type {number | string | undefined}
   */
  export let tabindex = "0";

  /**
   * Specify the title of the checkbox icon, shown as a tooltip on hover.
   * The icon is hidden from assistive technology.
   */
  export let iconDescription = "Tile checkmark";

  /** Set an id for the input element */
  export let id = useId("selectable-tile");

  /**
   * Specify a name attribute for the input.
   * @type {string}
   */
  export let name = "";

  /**
   * Specify the id of a form element outside the component to associate
   * the checkbox with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import { readable, writable } from "svelte/store";
  import BuiltinCheckboxCheckedFilled from "../icons/CheckboxCheckedFilled.svelte";
  import BuiltinCheckboxIcon from "../icons/CheckboxIcon.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { noop } from "../utils/noop.js";
  import TileWrapper from "./TileWrapper.svelte";

  const {
    CheckboxCheckedFilled = BuiltinCheckboxCheckedFilled,
    Checkbox: CheckboxIcon = BuiltinCheckboxIcon,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  const ctx = getContext("carbon:SelectableTileGroup");
  const hasGroup = ctx !== undefined;
  const add = ctx?.add ?? noop;
  const remove = ctx?.remove ?? noop;
  const update = ctx?.update ?? noop;
  const register = ctx?.register ?? (() => noop);
  const selectedValues = ctx?.selectedValues ?? readable([]);
  const groupName = ctx?.groupName ?? readable(undefined);
  const groupForm = ctx?.groupForm ?? readable(undefined);
  const groupDisabled = ctx?.groupDisabled ?? readable(false);
  const groupInvalid = ctx?.groupInvalid ?? readable(false);
  const groupSize = ctx?.groupSize ?? readable(undefined);
  $: effectiveSize = size ?? $groupSize;

  // A disabled group disables the input natively through its fieldset;
  // mirror that in the tile's styling and tab order. The `disabled`
  // attribute stays the tile's own.
  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || $groupDisabled || inDisabledFieldset;

  add({ value, selected });

  let unregister = register(value);
  onMount(() => () => unregister());

  let prevValue = value;

  // Captured from the checkbox's `click` event, which fires before `change`,
  // so the group's `update` knows whether Shift was held for range selection.
  let pendingShiftKey = false;

  $: if (hasGroup) {
    if (value !== prevValue) {
      remove(prevValue);
      unregister();
      unregister = register(value);
      add({ value, selected });
      prevValue = value;
    }
    const next = $selectedValues.includes(value);
    if (selected !== next) selected = next;
  }

  // A form reset restores the checkbox without a change event. Sync the
  // state to it and fire no `select`/`deselect`, like the other form
  // controls. In a group, `add`/`remove` update membership silently.
  function handleFormReset() {
    if (!ref) return;
    const nextSelected = ref.checked;
    if (hasGroup) {
      if (nextSelected) add({ value, selected: true });
      else remove(value);
    } else {
      selected = nextSelected;
    }
  }

  // Naming and description belong on the input, not the label.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: labelProps,
  } = splitAriaNaming($$restProps));

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable($$slots.decorator ? "active" : undefined);
</script>

<TileWrapper
  decorated={$$slots.decorator}
  state={aiLabelState}
  class="bx--tile__wrapper--selectable"
>
  <input
    use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
    bind:this={ref}
    use:formReset={handleFormReset}
    type="checkbox"
    tabindex={effectiveDisabled ? undefined : tabindex}
    class:bx--tile-input={true}
    checked={selected}
    {id}
    {value}
    name={$groupName ?? name}
    form={$groupForm ?? form}
    {title}
    {disabled}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    aria-invalid={$groupInvalid && !effectiveDisabled ? "true" : undefined}
    on:click={(event) => {
      pendingShiftKey = event.shiftKey;
    }}
    on:change={() => {
      if (!ref) return;
      const newSelected = ref.checked;
      selected = newSelected;
      if (hasGroup) {
        update({ value, selected: newSelected, shiftKey: pendingShiftKey });
      } else {
        dispatch(newSelected ? "select" : "deselect", id);
      }
      pendingShiftKey = false;
    }}
    on:change
    on:keydown
    on:keydown={(event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        // Toggle once per press, like Space; a held key would otherwise
        // toggle on every auto-repeat.
        if (event.repeat) return;
        // Dispatching (rather than `ref.click()`) lets Shift be forwarded onto
        // the resulting click, which still runs the checkbox's native
        // pre-click activation (toggle + a follow-up "change").
        /** @type {HTMLInputElement} */ (ref).dispatchEvent(
          new MouseEvent("click", {
            shiftKey: event.shiftKey,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
    }}
  />
  <label
    for={id}
    class:bx--tile={true}
    class:bx--tile--selectable={true}
    class:bx--tile--is-selected={selected}
    class:bx--tile--sm={effectiveSize === "sm"}
    class:bx--tile--disabled={effectiveDisabled}
    class:bx--tile--full-height={fullHeight}
    class:bx--tile--decorator-rounded={rounded && $$slots.decorator}
    class:bx--tile--ai-label={$aiLabelState === "active"}
    {...labelProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    <span
      aria-hidden="true"
      class:bx--tile__checkmark={true}
      class:bx--tile__checkmark--persistent={true}
    >
      {#if selected}
        <CheckboxCheckedFilled
          aria-label={iconDescription}
          title={iconDescription}
        />
      {:else}
        <CheckboxIcon aria-label={iconDescription} title={iconDescription} />
      {/if}
    </span>
    <span class:bx--tile-content={true}> <slot /> </span>
  </label>
  <svelte:fragment slot="decorator">
    <slot name="decorator" />
  </svelte:fragment>
</TileWrapper>
