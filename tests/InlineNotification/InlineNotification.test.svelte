<script lang="ts">
  import InlineNotification from "carbon-components-svelte/Notification/InlineNotification.svelte";

  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
</script>

<InlineNotification on:close={(e) => onclose?.(e)} {...$$restProps} />
