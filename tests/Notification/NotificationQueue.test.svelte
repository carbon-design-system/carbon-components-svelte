<svelte:options accessors />

<script lang="ts">
  import type NotificationQueueComponent from "carbon-components-svelte/Notification/NotificationQueue.svelte";
  import NotificationQueue from "carbon-components-svelte/Notification/NotificationQueue.svelte";
  import type { ComponentProps } from "svelte";

  export let position: ComponentProps<NotificationQueue>["position"] =
    "top-right";
  export let offsetTop: ComponentProps<NotificationQueue>["offsetTop"] =
    undefined;
  export let offsetLeft: ComponentProps<NotificationQueue>["offsetLeft"] =
    undefined;
  export let zIndex: ComponentProps<NotificationQueue>["zIndex"] = undefined;
  export let maxNotifications: ComponentProps<NotificationQueue>["maxNotifications"] =
    undefined;

  export let moreText: ComponentProps<NotificationQueue>["moreText"] =
    undefined;
  export let onMore: ComponentProps<NotificationQueue>["onMore"] = undefined;

  export let labelText: ComponentProps<NotificationQueue>["labelText"] =
    undefined;

  export let toastProps: ComponentProps<NotificationQueue>["toastProps"] =
    undefined;

  export let queue: NotificationQueueComponent | undefined = undefined;
</script>

<NotificationQueue
  {position}
  {offsetTop}
  {offsetLeft}
  {zIndex}
  {maxNotifications}
  {moreText}
  {onMore}
  {labelText}
  {toastProps}
  bind:this={queue}
/>
