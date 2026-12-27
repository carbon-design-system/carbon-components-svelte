<script lang="ts">
  import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";

  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
</script>

<ToastNotification on:close={(e) => onclose?.(e)} {...$$restProps} />
