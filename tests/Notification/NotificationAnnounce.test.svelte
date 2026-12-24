<script lang="ts">
  import InlineNotification from "carbon-components-svelte/Notification/InlineNotification.svelte";
  import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";

  export let type: "toast" | "inline" = "toast";
  export let open = false;
</script>

<svelte:component
  this={type === "toast" ? ToastNotification : InlineNotification}
  {open}
  kind="success"
  title="Instance created"
  subtitle="worker-fra-04 is starting"
/>
