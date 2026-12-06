<script>
  /**
   * @restProps {li} Rest props are spread to the root li, except `aria-label`, `aria-labelledby`, and `aria-describedby`, which go on the group. A consumer `aria-label` replaces the one from `labelText`.
   */

  /**
   * Set the selected radio group id.
   * @bindable writable
   */
  export let selectedId = "";

  /** Specify the label text */
  export let labelText = "";

  import { setContext } from "svelte";
  import { writable } from "svelte/store";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { addUniqueArrayItem } from "../utils/array-set-ops.js";
  import { batchStoreUpdates } from "../utils/batch-store-updates.js";

  /**
   * @type {import("svelte/store").Writable<string>}
   */
  const currentId = writable("");
  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<string>>}
   */
  const radioIds = writable([]);
  // Every item in the group calls addOption once to register itself; batch
  // same-microtask registrations into a single flush instead of notifying
  // subscribers once per item.
  const batchedRadioIdsUpdate = batchStoreUpdates(radioIds);

  /**
   * @type {(data: { id: string }) => void}
   */
  function addOption({ id }) {
    batchedRadioIdsUpdate((current) => addUniqueArrayItem(current, id));
  }

  /**
   * @type {(data: { id: string }) => void}
   */
  function setOption({ id }) {
    selectedId = id;
  }

  setContext("carbon:ContextMenuRadioGroup", {
    currentId,
    radioIds,
    addOption,
    setOption,
  });

  $: currentId.set(selectedId);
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
