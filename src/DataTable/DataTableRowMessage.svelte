<script>
  /** What a row that can't be saved needs, and what to know about it. */

  /** @type {string} */
  export let id;

  /** @type {import("./row-edit.js").RowMessages} */
  export let messages;

  /** Set to `true` while a field above shows the icon of a problem. */
  export let editing = false;

  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();
</script>

<div {id} class:bx--table-row-message__text={true}>
  {#if messages.errors}
    <div class:bx--table-row-message__line={true}>
      {#if !editing || messages.warnings}
        <WarningFilled class="bx--table-row-message__icon" />
      {/if}
      <span>{Object.values(messages.errors).join(". ")}</span>
    </div>
  {/if}
  {#if messages.warnings}
    <div
      class:bx--table-row-message__line={true}
      class:bx--table-row-message__line--warning={true}
    >
      <WarningAltFilled class="bx--table-row-message__icon--warning" />
      <span>{Object.values(messages.warnings).join(". ")}</span>
    </div>
  {/if}
</div>
