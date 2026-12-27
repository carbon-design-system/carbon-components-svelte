<script>
  /** What a row that can't be saved needs. */

  /** @type {string} */
  export let id;

  /** @type {Record<string, string>} */
  export let messages;

  /** Set to `true` while a field above shows the icon. */
  export let editing = false;

  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { WarningFilled = BuiltinWarningFilled } = getIconContext();
</script>

<div {id} class:bx--table-row-message__text={true}>
  {#if !editing}
    <WarningFilled class="bx--table-row-message__icon" />
  {/if}
  <span>{Object.values(messages).join(". ")}</span>
</div>
