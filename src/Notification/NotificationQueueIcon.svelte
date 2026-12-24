<script>
  /**
   * Internal. The status icon of a toast in a queue, or a spinner for a job
   * without a known end.
   */

  /** @type {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"} */
  export let kind = "error";

  export let lowContrast = false;

  export let iconDescription = "";

  export let loading = false;

  import Loading from "../Loading/Loading.svelte";
  import NotificationIcon from "./NotificationIcon.svelte";
</script>

{#if loading}
  <div
    class:bx--toast-notification__icon={true}
    class:bx--notification-queue__spinner={true}
  >
    <Loading small decorative withOverlay={false} />
  </div>
{:else}
  <NotificationIcon {kind} {lowContrast} {iconDescription} />
{/if}
