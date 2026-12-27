<script lang="ts">
  import { Button, NotificationQueue } from "carbon-components-svelte";

  let queue: NotificationQueue | undefined;
  let undone = false;

  // `?offset=0` sets both sides.
  const offset =
    new URLSearchParams(location.search).get("offset") ?? undefined;
</script>

<svelte:window
  on:keydown={(e) => {
    if (e.key === "Delete") queue?.clear();
  }}
/>

<div data-testid="notification-queue-root">
  <NotificationQueue
    bind:this={queue}
    maxNotifications={2}
    offsetLeft={offset}
    offsetRight={offset}
  />
  <Button
    data-testid="nq-add"
    on:click={() => {
      queue?.add({ title: "Toast A" });
    }}
  >
    Add toast
  </Button>
  {#each ["T1", "T2", "T3"] as title (title)}
    <Button
      data-testid="nq-{title.toLowerCase()}"
      on:click={() => {
        queue?.add({ title });
      }}
    >
      {title}
    </Button>
  {/each}
  <Button
    data-testid="nq-timed"
    on:click={() => {
      queue?.add({ title: "Quick", timeout: 400 });
    }}
  >
    Add timed
  </Button>
  <Button
    data-testid="nq-slow"
    on:click={() => {
      queue?.add({ title: "Slow", timeout: 800 });
    }}
  >
    Add slow
  </Button>
  <Button
    data-testid="nq-action"
    on:click={() => {
      queue?.add({
        title: "Report deleted",
        timeout: 400,
        action: { label: "Undo", onClick: () => (undone = true) },
      });
    }}
  >
    Add with action
  </Button>
  <p data-testid="nq-undone">{undone ? "Undone" : "Not undone"}</p>
</div>
