<script>
  /**
   * Internal. Shown while files hang over a drop area: how many, where they
   * go, and which won't fit. The parent announces the same text.
   */

  /** Set to `true` to cover the window instead of the parent */
  export let isWindow = false;

  /** @type {string} */
  export let text = "";

  /** @type {string} */
  export let refusedText = "";

  import Portal from "../Portal/Portal.svelte";
  import BuiltinUpload from "../icons/Upload.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Upload = BuiltinUpload, WarningAltFilled = BuiltinWarningAltFilled } =
    getIconContext();
</script>

{#if isWindow}
  <Portal
    aria-hidden="true"
    class="bx--file-drop-overlay bx--file-drop-overlay--window"
  >
    <div class:bx--file-drop-overlay__text={true}>
      <Upload size={24} />
      <strong>{text}</strong>
      {#if refusedText}
        <span><WarningAltFilled />{refusedText}</span>
      {/if}
    </div>
  </Portal>
{:else}
  <div aria-hidden="true" class:bx--file-drop-overlay={true}>
    <div class:bx--file-drop-overlay__text={true}>
      <Upload size={24} />
      <strong>{text}</strong>
      {#if refusedText}
        <span><WarningAltFilled />{refusedText}</span>
      {/if}
    </div>
  </div>
{/if}
