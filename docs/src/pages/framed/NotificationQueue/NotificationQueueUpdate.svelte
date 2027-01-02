<script>
  import { Button, NotificationQueue } from "carbon-components-svelte";
  import { onMount } from "svelte";

  let queue;
  let interval;

  onMount(() => () => clearInterval(interval));
</script>

<NotificationQueue bind:this={queue} />

<Button
  on:click={() => {
    const id = queue.add({
      id: "upload",
      kind: "info",
      title: "Uploading...",
      subtitle: "0%",
      hideCloseButton: true,
    });

    let progress = 0;
    clearInterval(interval);
    interval = setInterval(() => {
      progress += 25;
      if (progress < 100) {
        queue.update(id, { subtitle: `${progress}%` });
      } else {
        clearInterval(interval);
        queue.update(id, {
          kind: "success",
          title: "Upload complete",
          subtitle: "All files have been uploaded.",
          hideCloseButton: false,
          timeout: 3000,
        });
      }
    }, 600);
  }}
>
  Start upload
</Button>
