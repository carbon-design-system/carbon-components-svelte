<script lang="ts">
  import {
    Button,
    createMessages,
    NotificationQueue,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const params = new URLSearchParams(location.search);
  const messages = createMessages();
  const { attention, unread } = messages;
  let backup = "";

  // Both need action, so that neither times out during a test.
  onMount(() => {
    backup = messages.add({
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      needsAction: true,
      action: { label: "Make room" },
    });
    messages.add({
      title: "Importing customers.csv",
      needsAction: true,
      progress: {
        value: 62,
        text: "12,400 of 20,000 rows, about 3 minutes left",
      },
    });
  });
</script>

<main style:padding="1rem">
  <h1>Notifications</h1>
  <p>
    {$attention} need attention, {$unread} unread, {$messages.length} in all
  </p>
  <Button
    on:click={() =>
      messages.resolve(backup, {
        by: "Priya Raman",
        title: "accounts-db is backed up",
        subtitle: undefined,
      })}
  >
    Solve
  </Button>
</main>

<NotificationQueue
  {messages}
  position={params.has("top") ? "top-end" : "bottom-end"}
  toastProps={{ lowContrast: params.has("low") }}
/>
