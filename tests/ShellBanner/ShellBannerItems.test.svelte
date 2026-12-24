<script lang="ts">
  import NotificationActionButton from "carbon-components-svelte/Notification/NotificationActionButton.svelte";
  import ShellBanner from "carbon-components-svelte/UIShell/ShellBanner.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ComponentProps<ShellBanner>["items"] = [];
  export let announce = false;
  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
</script>

<button type="button">Before</button>
<ShellBanner
  {items}
  {announce}
  dismissible
  data-testid="banner"
  on:close={(event) => onclose?.(event)}
>
  <svelte:fragment slot="actions" let:item>
    {#if item?.kind === "error"}
      <NotificationActionButton>About {item.title}</NotificationActionButton>
    {/if}
  </svelte:fragment>
</ShellBanner>
