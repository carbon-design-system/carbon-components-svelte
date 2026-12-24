<script>
  import { Button, NotificationQueue, Stack } from "carbon-components-svelte";

  let queue;
  let count = 0;
  let maxNotifications = 3;

  function add() {
    count += 1;
    queue.add({
      kind: "success",
      title: `Backup ${count} is done`,
      subtitle: "96 GB in 4 minutes.",
      timeout: 10_000,
    });
  }

  function addError() {
    queue.add({
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      action: { label: "Make room" },
    });
  }
</script>

<NotificationQueue
  bind:this={queue}
  position="bottom-end"
  {maxNotifications}
  moreText={(count) => `Show ${count} more`}
  onMore={() => {
    maxNotifications = 10;
  }}
/>

<Stack orientation="horizontal" gap={3}>
  <Button on:click={add}>Add a notification</Button>
  <Button kind="tertiary" on:click={addError}>Add an error</Button>
</Stack>
