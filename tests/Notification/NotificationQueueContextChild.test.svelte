<script lang="ts">
  import { getNotificationQueue } from "carbon-components-svelte/Notification/notification-queue-context.js";

  export let onQueue: (queue: ReturnType<typeof getNotificationQueue>) => void;

  onQueue(getNotificationQueue());
</script>
