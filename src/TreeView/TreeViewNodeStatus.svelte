<script>
  /**
   * The status at the end of a row: the node's own, or the worst one inside
   * a closed branch and how many nodes have it.
   */

  /** @type {any} */
  export let node;

  /** Set to `true` when the rows of the node's children show their own. */
  export let open = false;

  /** Set to `true` in a copy of a row, for its text to have no `id`. */
  export let isCopy = false;

  import { getContext } from "svelte";
  import IconIndicator from "../IconIndicator/IconIndicator.svelte";
  import { idToken } from "../utils/id-token.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import {
    isStatus,
    risingStatuses,
    statusRank,
  } from "../utils/tree-status.js";

  const localeContext = getLocaleContext();

  const { treeId, statusCounts, statusTexts, goToProblem } =
    getContext("carbon:TreeView");

  $: own = isStatus(node.status) ? node.status : undefined;
  $: inside = open ? [] : risingStatuses($statusCounts.get(node.id));
  // A branch shows its own status unless a worse one is inside.
  $: count =
    inside.length > 0 && !(own && statusRank(own) <= statusRank(inside[0][0]))
      ? inside[0][1]
      : 0;
  $: kind = count > 0 ? inside[0][0] : own;
  $: number = count > 0 ? count.toLocaleString($localeContext.locale) : "";
  $: spoken = [
    own && $statusTexts.statusText(own),
    inside.length > 0 &&
      $statusTexts.statusInsideText(
        inside
          .map(
            ([kind, count]) =>
              `${count.toLocaleString($localeContext.locale)} ${$statusTexts.statusText(kind, count)}`,
          )
          .join(", "),
      ),
  ]
    .filter(Boolean)
    .join(", ");
  $: domId = `${$treeId}-${idToken(node.id)}`;
</script>

{#if kind}<span
    id={isCopy ? undefined : `${domId}__status`}
    class:bx--visually-hidden={true}>, {spoken}</span
  >
  <span
    class:bx--tree-node__status={true}
    class:bx--tree-node__status--inside={count > 0}
    style:--ccs-tree-status-digits={number.length || undefined}
    aria-hidden="true"
    on:click={(event) => {
      if (count === 0) return;
      event.stopPropagation();
      event.preventDefault();
      goToProblem(1, node.id);
    }}
    ><span class:bx--tree-node__status__text={true}
      >{#if count > 0}{number}{" "}{/if}<span
        class:bx--tree-node__status__word={true}
        >{$statusTexts.statusText(kind, count > 0 ? count : undefined)}</span
      ></span
    ><IconIndicator {kind} label="" hideLabel /></span
  >{/if}
