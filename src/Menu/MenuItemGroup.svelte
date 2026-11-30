<script>
  /**
   * @restProps {li} Rest props are spread to the root li, except `aria-label`, `aria-labelledby`, and `aria-describedby`, which go on the group. A consumer `aria-label` replaces the one from `labelText`.
   */

  /**
   * Specify the selected ids.
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let selectedIds = [];

  /** Specify the label text */
  export let labelText = "";

  import { getContext, setContext } from "svelte";
  import { writable } from "svelte/store";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import {
    addUniqueArrayItem,
    toggleArrayItem,
  } from "../utils/array-set-ops.js";

  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<string>>}
   */
  const currentIds = writable([]);

  const seededIds = getContext("carbon:Menu")?.seededIds ?? new Set();

  // A menu unmounts its items when it closes, so items re-seed on every open.
  // Only honor a `selected` item once, and only when the group opens without
  // a selection, otherwise reopening the menu would restore it.
  const isSeedable = selectedIds.length === 0;

  /**
   * @type {(data: { id: string }) => void}
   */
  function addOption({ id }) {
    if (seededIds.has(id)) return;
    seededIds.add(id);
    if (!isSeedable) return;
    selectedIds = addUniqueArrayItem(selectedIds, id);
  }

  /**
   * @type {(data: { id: string }) => void}
   */
  function toggleOption({ id }) {
    selectedIds = toggleArrayItem(selectedIds, id);
  }

  setContext("carbon:MenuItemGroup", {
    currentIds,
    addOption,
    toggleOption,
  });

  $: currentIds.set(selectedIds);
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: rootProps,
  } = splitAriaNaming($$restProps));
</script>

<li role="none" {...rootProps}>
  <ul
    role="group"
    aria-label={ariaLabel ?? labelText}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
  >
    <slot />
  </ul>
</li>
