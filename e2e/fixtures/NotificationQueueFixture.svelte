<script>
  import {
    Button,
    NotificationQueue,
    SidePanel,
  } from "carbon-components-svelte";

  let queue;
  let undone = false;

  // `?offset=0` sets both sides.
  // `?panel` opens a side panel without an overlay.
  const params = new URLSearchParams(location.search);
  const offset = params.get("offset") ?? undefined;
  let panelOpen = params.has("panel");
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
  <Button
    data-testid="nq-t1"
    on:click={() => {
      queue?.add({ title: "T1" });
    }}
  >
    T1
  </Button>
  <Button
    data-testid="nq-t2"
    on:click={() => {
      queue?.add({ title: "T2" });
    }}
  >
    T2
  </Button>
  <Button
    data-testid="nq-t3"
    on:click={() => {
      queue?.add({ title: "T3" });
    }}
  >
    T3
  </Button>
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
  <SidePanel bind:open={panelOpen} titleText="Backup">Details</SidePanel>
  <p data-testid="nq-undone">{undone ? "Undone" : "Not undone"}</p>
</div>
