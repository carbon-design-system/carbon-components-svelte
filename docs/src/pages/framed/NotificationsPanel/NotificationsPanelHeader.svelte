<script>
  import {
    BadgeIndicator,
    Button,
    ButtonSet,
    Content,
    createMessages,
    Header,
    HeaderAction,
    HeaderUtilities,
    NotificationQueue,
    NotificationsPanel,
    SkipToContent,
  } from "carbon-components-svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";

  const HOUR = 3_600_000;
  const messages = createMessages([
    {
      id: "backup",
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      source: "Database backups",
      needsAction: true,
      action: { label: "Make room", onClick: () => solve() },
      timestamp: Date.now() - HOUR / 4,
    },
    {
      title: "Importing customers.csv",
      source: "Object storage",
      progress: { value: 62, text: "About 3 minutes left" },
    },
    {
      title: "Lena Vogt gave you access to Finance Germany",
      source: "Access",
      timestamp: Date.now() - HOUR,
    },
    {
      kind: "success",
      title: "4 snapshots created",
      source: "Snapshots",
      items: ["accounts-db", "orders-db", "billing-api-01", "search"],
      read: true,
      timestamp: Date.now() - 26 * HOUR,
    },
  ]);
  const { attention, unread } = messages;

  let isOpen = false;
  let count = 0;

  function solve() {
    messages.resolve("backup", {
      by: "Priya Raman",
      title: "accounts-db is backed up",
      subtitle: undefined,
    });
  }

  function restart() {
    count += 1;
    messages.add({
      kind: "success",
      title: `web-${count} restarted`,
      source: "Instances",
    });
  }
</script>

<Header companyName="IBM" platformName="Cloud">
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderUtilities style="--ccs-header-panel-width: 22rem">
    <HeaderAction
      bind:isOpen
      anchored
      iconDescription="Notifications, {$attention} need attention"
      tooltipAlignment="end"
      icon={Notification}
      closeIcon={Notification}
    >
      <svelte:fragment slot="badge">
        {#if $attention + $unread > 0}
          <BadgeIndicator aria-hidden="true" count={$attention} />
        {/if}
      </svelte:fragment>
      <NotificationsPanel
        {messages}
        settingsText="Notification settings"
        viewAllText="All notifications"
      />
    </HeaderAction>
  </HeaderUtilities>
</Header>

<Content>
  <ButtonSet>
    <Button on:click={restart}>Restart an instance</Button>
    <Button kind="secondary" on:click={solve}>
      Solve the backup as somebody else
    </Button>
  </ButtonSet>
</Content>

<NotificationQueue
  {messages}
  position="bottom-end"
  moreText={(count) => `${count} more`}
  onMore={() => {
    isOpen = true;
  }}
/>
