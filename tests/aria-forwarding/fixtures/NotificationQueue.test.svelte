<script lang="ts">
  import NotificationQueue from "carbon-components-svelte/Notification/NotificationQueue.svelte";
  import { onMount } from "svelte";

  let queue: NotificationQueue;

  // The queue renders its region only while it holds a notification.
  onMount(() => {
    queue.add({ title: "Saved", timeout: 0 });
  });
</script>

<NotificationQueue bind:this={queue} {...$$restProps} />
