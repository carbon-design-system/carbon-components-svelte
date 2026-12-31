<script>
  /**
   * @restProps {div}
   * @template {string | number} [Value=string | number]
   * @event {ReadonlyArray<Value>} change - Dispatched when the user selects or unselects a tag, with the values of the selected tags.
   */

  /**
   * Set the values of the selected tags, by the `value` of each tag.
   * Always an array, even in `single` mode (0 or 1 entries).
   * @type {ReadonlyArray<Value>}
   * @bindable writable
   */
  export let selected = [];

  /**
   * Specify the selection behavior. `single` allows at most one selected
   * tag; selecting it again clears it unless `required` is set.
   * @type {"multiple" | "single"}
   */
  export let selectionMode = "multiple";

  /** Set to `true` so the last selected tag can't be unselected */
  export let required = false;

  /**
   * Specify the size of the tags. The `size` of a tag takes precedence.
   * @type {"xs" | "sm" | "default" | "lg" | "md" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable all tags in the group */
  export let disabled = false;

  /**
   * Specify the legend text, which names the group. Set `aria-label` or
   * `aria-labelledby` for a group without one.
   */
  export let legendText = "";

  /** Set to `true` to visually hide the legend */
  export let hideLegend = false;

  /**
   * Specify a name to submit the values of the selected tags with a form. A
   * reset of the form restores the selection the group started with.
   * @type {string | undefined}
   */
  export let name = undefined;

  /** Set an id for the element */
  export let id = useId("selectable-tag-group");

  /**
   * Obtain a reference to the HTML element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, setContext, tick } from "svelte";
  import { get, readonly, writable } from "svelte/store";
  import Stack from "../Stack/Stack.svelte";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import { normalizeTagSize } from "../utils/size-aliases.js";

  createIdScope(id);

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  const TAG_SELECTOR = "button.bx--tag--selectable";
  const defaultSelected = selected;

  /**
   * `single` mode treats only the first entry as selected. The rest of a
   * longer `selected` stays until the user picks a tag.
   * @param {ReadonlyArray<Value>} values
   * @param {"multiple" | "single"} mode
   */
  function effective(values, mode) {
    return mode === "single" ? values.slice(0, 1) : values;
  }

  // Set from the start, for the first render on the server.
  /** @type {import("svelte/store").Writable<Set<Value>>} */
  const selectedValues = writable(new Set(effective(selected, selectionMode)));
  const groupDisabled = writable(disabled);
  /** @type {import("svelte/store").Writable<"xs" | "sm" | "default" | "lg" | undefined>} */
  const groupSize = writable(normalizeTagSize(size));
  /** @type {import("svelte/store").Writable<HTMLButtonElement | null>} */
  const tabStop = writable(null);

  // A disabled `<fieldset>` around the group disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  $: current = effective(selected, selectionMode);
  $: selectedValues.set(new Set(current));
  $: groupDisabled.set(effectiveDisabled);
  $: groupSize.set(normalizeTagSize(size));

  /**
   * @param {Value} value
   * @returns {boolean | null} Whether the tag is selected now, or `null` when nothing changed.
   */
  function toggle(value) {
    const values = effective(selected, selectionMode);
    const isSelected = values.includes(value);
    if (isSelected && required && values.length <= 1) return null;
    if (selectionMode === "single") selected = isSelected ? [] : [value];
    else if (isSelected) selected = values.filter((item) => item !== value);
    else selected = [...values, value];
    dispatch("change", selected);
    return !isSelected;
  }

  /** @returns {HTMLButtonElement[]} */
  function tags() {
    return Array.from(ref?.querySelectorAll(TAG_SELECTOR) ?? []);
  }

  let initialTabStopClaimed = false;

  /**
   * Tags call this as they initialize, in order, so the server's HTML has one
   * tab stop: the first selected tag, or the first one.
   * @param {Value} value
   * @param {boolean} isDisabled
   */
  function claimInitialTabStop(value, isDisabled) {
    const values = effective(selected, selectionMode);
    if (initialTabStopClaimed || isDisabled) return false;
    if (values.length > 0 && !values.includes(value)) return false;
    initialTabStopClaimed = true;
    return true;
  }

  /** Tags call this when one comes, goes, or changes `disabled`. */
  function updateTabStop() {
    tick().then(() => {
      const stop = get(tabStop);
      const enabled = tags().filter((tag) => !tag.disabled);
      if (stop && enabled.includes(stop)) return;
      tabStop.set(
        enabled.find((tag) => tag.getAttribute("aria-pressed") === "true") ??
          enabled[0] ??
          null,
      );
    });
  }

  /** @param {FocusEvent} event */
  function handleFocusIn({ target }) {
    if (target instanceof HTMLButtonElement && target.matches(TAG_SELECTOR)) {
      tabStop.set(target);
    }
  }

  setContext("carbon:SelectableTagGroup", {
    selectedValues: readonly(selectedValues),
    disabled: readonly(groupDisabled),
    size: readonly(groupSize),
    tabStop: readonly(tabStop),
    toggle,
    claimInitialTabStop,
    updateTabStop,
  });
</script>

<div
  bind:this={ref}
  {id}
  role="toolbar"
  aria-disabled={effectiveDisabled ? "true" : undefined}
  aria-labelledby={legendText ? `${id}-legend` : undefined}
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:formReset={() => (selected = defaultSelected)}
  use:rovingFocus={{
    selector: TAG_SELECTOR,
    rtl: () => resolveLayoutDirection($layoutDirection, ref) === "rtl",
    wrap: true,
    skipDisabled: true,
    focusOnMove: false,
    getActiveIndex: () =>
      $tabStop ? Math.max(0, tags().indexOf($tabStop)) : 0,
    onMove: (index, event) => {
      // Leave Alt/Ctrl/Meta+Arrow (Back, scroll) to the browser.
      if (hasModifierKey(event)) return;
      event.preventDefault();
      tags()[index]?.focus();
    },
  }}
  {...$$restProps}
  on:focusin={handleFocusIn}
>
  {#if legendText}
    <span
      id="{id}-legend"
      class:bx--label={true}
      class:bx--label--disabled={effectiveDisabled}
      class:bx--visually-hidden={hideLegend}
    >
      {legendText}
    </span>
  {/if}
  <Stack orientation="horizontal" align="center" wrap="wrap" gap={3}>
    <slot />
  </Stack>
  {#if name}
    {#each current as value (value)}
      <input type="hidden" {name} {value} disabled={effectiveDisabled} />
    {/each}
  {/if}
</div>
