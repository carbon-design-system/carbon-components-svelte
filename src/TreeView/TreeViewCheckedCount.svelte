<script>
  /** How much of a partly checked branch is checked, such as "5 of 24". */

  /** @type {string | number} */
  export let id;

  import { getContext } from "svelte";

  const { treeId, checkTallies, branchText } = getContext("carbon:TreeView");

  $: tally = $checkTallies?.get(id);
  $: value = tally
    ? $branchText(tally.known ? "checkedCount" : "checkedCountMore", {
        checked: tally.checked,
        total: tally.total,
      })
    : "";
</script>

{#if tally}<span id="{$treeId}-{id}__count" class:bx--visually-hidden={true}
    >, {$branchText("checkedCountLabel", { value })}</span
  ><span class:bx--tree-node__count={true} aria-hidden="true"
    ><span>{value}</span></span
  >{/if}
