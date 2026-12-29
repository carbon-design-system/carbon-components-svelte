<script>
  /**
   * @restProps {li} Rest props are spread to the root li, except `aria-label`, `aria-labelledby`, and `aria-describedby`, which go on the group. A consumer `aria-label` replaces the one from `labelText`.
   */

  /**
   * The ids of the checked options in the group.
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let selectedIds = [];

  /** Specify the label text */
  export let labelText = "";

  import { setContext } from "svelte";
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

  /**
   * @type {(data: { id: string }) => void}
   */
  function addOption({ id }) {
    selectedIds = addUniqueArrayItem(selectedIds, id);
  }

  /**
   * @type {(data: { id: string }) => void}
   */
  function toggleOption({ id }) {
    selectedIds = toggleArrayItem(selectedIds, id);
  }

  setContext("carbon:ContextMenuGroup", {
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
