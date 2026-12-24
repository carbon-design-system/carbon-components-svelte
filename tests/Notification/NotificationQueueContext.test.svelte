<script lang="ts">
  import NotificationQueue from "carbon-components-svelte/Notification/NotificationQueue.svelte";
  import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";
  import type { Messages } from "carbon-components-svelte/Notification/messages.js";
  import type { NotificationQueueApi } from "carbon-components-svelte/Notification/notification-queue-context.js";
  import NotificationQueueContextChild from "./NotificationQueueContextChild.test.svelte";

  export let messages: Messages | undefined = undefined;
  export let onQueue: (queue: NotificationQueueApi) => void;
</script>

<NotificationQueue {messages}>
  <NotificationQueueContextChild {onQueue} />
  <ToastNotification title="On the page" timeout={1000}>
    <button slot="actions" type="button">Action</button>
  </ToastNotification>
</NotificationQueue>
