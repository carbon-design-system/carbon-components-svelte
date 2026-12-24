<script>
  /** Internal. The line of a `NotificationQueue` that says how many wait. */

  /** @type {string} */
  export let text = "";

  /** @type {undefined | ((event: MouseEvent) => void)} */
  export let onPress = undefined;

  export let lowContrast = false;
</script>

<!-- The attribute tells the queue that this is not the place of a toast. -->
{#if onPress}
  <button
    type="button"
    data-queue-entry=""
    class:bx--notification-queue__more={true}
    class:bx--notification-queue__more--button={true}
    class:bx--notification-queue__more--low-contrast={lowContrast}
    on:click={onPress}
  >
    {text}
  </button>
{:else}
  <div
    data-queue-entry=""
    class:bx--notification-queue__more={true}
    class:bx--notification-queue__more--low-contrast={lowContrast}
  >
    {text}
  </div>
{/if}
