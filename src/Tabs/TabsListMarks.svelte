<script>
  /** Internal. What stands at the end of a tab in the list of all tabs. */

  /** @type {{ unsaved?: boolean; pinned?: boolean }} */
  export let tab;

  export let selected = false;

  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinPinFilled from "../icons/PinFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Checkmark = BuiltinCheckmark, PinFilled = BuiltinPinFilled } =
    getIconContext();
</script>

{#if tab.pinned || tab.unsaved}
  <span class:bx--tabs__list-marks={true}>
    {#if tab.unsaved}
      <span class:bx--tabs__unsaved-dot={true}></span>
    {/if}
    {#if tab.pinned}
      <PinFilled size={12} />
    {/if}
  </span>
{:else if selected}
  <Checkmark />
{/if}
