<script lang="ts">
  import type { Messages } from "carbon-components-svelte/Notification/messages.js";
  import NotificationsPanel from "carbon-components-svelte/NotificationsPanel/NotificationsPanel.svelte";
  import HeaderAction from "carbon-components-svelte/UIShell/HeaderAction.svelte";

  export let messages: Messages;
  export let isOpen = true;
  export let prevent = false;
  export let settingsText = "";
  export let onClose: (trigger: string) => void;
  export let onSettings: (id: string | undefined) => void = () => {};
</script>

<HeaderAction
  bind:isOpen
  iconDescription="Notifications"
  on:close={({ detail }) => onClose(detail.trigger)}
>
  <NotificationsPanel
    {messages}
    {settingsText}
    viewAllText="All notifications"
    viewAllHref="#all"
    on:settings={({ detail }) => onSettings(detail.message?.id)}
    on:open:message={(event) => prevent && event.preventDefault()}
  />
</HeaderAction>
