<script lang="ts">
  import { Button, NotificationQueue } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const params = new URLSearchParams(location.search);
  const lowContrast = params.has("low");
  let queue: NotificationQueue | undefined;
  let opened = false;

  onMount(() => {
    for (const title of ["orders-db", "billing-db", "sessions-db"]) {
      queue?.add({
        kind: "success",
        title: `${title} is backed up`,
        subtitle: "96 GB in 4 minutes.",
        lowContrast,
      });
    }
    queue?.add({
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      action: { label: "Make room" },
      lowContrast,
    });
    queue?.add({
      kind: "success",
      title: "search-index is backed up",
      subtitle: "51 GB in 2 minutes.",
      lowContrast,
    });
  });
</script>

<main style:padding="1rem">
  <div style:display="flex" style:justify-content="space-between">
    <h1>Database backups</h1>
    <Button>Back up now</Button>
  </div>
  <p>{opened ? "Opened" : "Every night at 02:00, kept for 30 days"}</p>
</main>

<NotificationQueue
  bind:this={queue}
  position={params.has("top") ? "top-end" : "bottom-end"}
  moreText={(count) => `${count} more in Notifications`}
  onMore={params.has("text") ? undefined : () => (opened = true)}
/>
