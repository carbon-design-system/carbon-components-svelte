<script>
  /** The name field in the row of a node that is renamed or added. */

  /** @type {string} */
  export let text = "";

  /** Set to `true` for a node with children, whose name has no file ending. */
  export let isBranch = false;

  import { getContext } from "svelte";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import { nameEnd } from "../utils/tree-edits.js";

  const {
    treeId,
    editError,
    editBusy,
    renameLabel,
    handleEditOpen,
    handleEditInput,
    handleEditKeyDown,
    handleEditBlur,
  } = getContext("carbon:TreeView");

  /** @type {null | HTMLInputElement} */
  let ref = null;

  /** @param {HTMLInputElement} input */
  function focusName(input) {
    handleEditOpen(document.activeElement);
    input.focus();
    input.setSelectionRange(0, nameEnd(input.value, isBranch));
  }

  $: errorId = `${$treeId}-name-error`;
</script>

<input
  bind:this={ref}
  class:bx--tree-node__rename={true}
  class:bx--tree-node__rename--invalid={$editError}
  aria-label={$renameLabel}
  aria-invalid={$editError ? "true" : undefined}
  aria-describedby={$editError ? errorId : undefined}
  aria-busy={$editBusy ? "true" : undefined}
  readonly={$editBusy}
  autocomplete="off"
  spellcheck="false"
  value={text}
  use:focusName
  on:click|stopPropagation
  on:dblclick|stopPropagation
  on:input={handleEditInput}
  on:keydown|stopPropagation={handleEditKeyDown}
  on:blur={handleEditBlur}
/>
{#if $editError}
  <FloatingPortal anchor={ref} open>
    <div id={errorId} role="alert" class:bx--tree-node__name-error={true}>
      {$editError}
    </div>
  </FloatingPortal>
{/if}
