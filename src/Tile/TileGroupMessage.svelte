<script>
  /**
   * Internal. The error, warning or helper text below the tiles of a
   * TileGroup or SelectableTileGroup.
   */

  export let showInvalid = false;
  export let showWarn = false;
  export let invalidText = "";
  export let warnText = "";
  export let helperText = "";
  export let disabled = false;

  /** @type {{ helperId: string, errorId: string, warnId: string }} */
  export let ids;

  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();
</script>

{#if showInvalid}
  <div class:bx--tile-group__validation-msg={true}>
    <WarningFilled class="bx--tile-group__invalid-icon" />
    {#if invalidText}
      <div id={ids.errorId} role="alert" class:bx--form-requirement={true}>
        {invalidText}
      </div>
    {/if}
  </div>
{:else if showWarn}
  <div
    class:bx--tile-group__validation-msg={true}
    class:bx--tile-group__validation-msg--warning={true}
  >
    <WarningAltFilled
      class="bx--tile-group__invalid-icon bx--tile-group__invalid-icon--warning"
    />
    {#if warnText}
      <div id={ids.warnId} class:bx--form-requirement={true}>{warnText}</div>
    {/if}
  </div>
{:else if helperText}
  <div
    id={ids.helperId}
    class:bx--form__helper-text={true}
    class:bx--form__helper-text--disabled={disabled}
  >
    {helperText}
  </div>
{/if}
