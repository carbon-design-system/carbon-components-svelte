<script lang="ts">
  import {
    BadgeIndicator,
    Content,
    createMessages,
    Header,
    HeaderAction,
    HeaderGlobalAction,
    HeaderUtilities,
    NotificationQueue,
    NotificationsPanel,
    SkipToContent,
  } from "carbon-components-svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import UserAvatar from "carbon-icons-svelte/lib/UserAvatar.svelte";

  // `?open` opens the panel, `?plain` puts it on the page, `?classic` takes
  // the dark header, `?few` and `?empty` set how many there are.
  const params = new URLSearchParams(location.search);
  const now = Date.UTC(2026, 11, 21, 9, 14);
  const at = (hours: number) => now - hours * 3_600_000;

  const list: Parameters<typeof createMessages>[0] = [
    {
      id: "backup",
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      source: "Database backups",
      needsAction: true,
      action: { label: "Make room" },
      timestamp: at(0.1),
    },
    {
      id: "certificate",
      kind: "warning",
      title: "Certificate for api.example.com ends in 9 days",
      source: "Certificates",
      needsAction: true,
      action: { label: "Renew" },
      timestamp: at(20),
    },
    {
      id: "import",
      title: "Importing customers.csv",
      source: "Object storage",
      progress: {
        value: 62,
        text: "12,400 of 20,000 rows, about 3 minutes left",
      },
      timestamp: at(0.2),
    },
    {
      id: "worker",
      kind: "success",
      title: "worker-fra-03 is running again",
      source: "Instances",
      href: "#worker",
      timestamp: at(1),
    },
    {
      id: "access",
      title: "Lena Vogt gave you access to Finance Germany",
      source: "Access",
      timestamp: at(2),
    },
    {
      id: "snapshots",
      kind: "success",
      title: "4 snapshots created",
      source: "Snapshots",
      items: ["accounts-db", "orders-db", "billing-api-01", "search"],
      read: true,
      timestamp: at(12),
    },
    {
      id: "maintenance",
      title: "Maintenance in Madrid on January 9",
      source: "Network",
      read: true,
      timestamp: at(70),
    },
  ];
  const messages = createMessages(
    params.has("empty") ? [] : list.slice(0, params.has("few") ? 1 : undefined),
  );
  const { attention, unread } = messages;

  let isOpen = params.has("open");
  let events: string[] = [];
  const log = (event: string) => (events = [...events, event]);

  // Called from tests: a click outside the panel would close it.
  Object.assign(window, { messages });
</script>

{#if params.has("plain")}
  <div style:inline-size="22rem">
    <NotificationsPanel
      {messages}
      {now}
      locale="en"
      timeZone="UTC"
      on:open:message={({ detail }) => log(`open:${detail.message.id}`)}
    />
  </div>
{:else}
  <Header
    companyName="IBM"
    platformName="Cloud"
    theme={params.has("classic") ? "classic" : undefined}
  >
    <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
    <HeaderUtilities style="--ccs-header-panel-width: 22rem">
      <HeaderGlobalAction iconDescription="Help" icon={Help} />
      <HeaderAction
        bind:isOpen
        anchored
        iconDescription="Notifications, {$attention} need attention"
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
          {now}
          locale="en"
          timeZone="UTC"
          settingsText="Notification settings"
          viewAllText="All notifications"
          emptyDescription="Failed backups, ending certificates and finished jobs show up here."
          on:open:message={({ detail }) => log(`open:${detail.message.id}`)}
          on:settings={({ detail }) => log(`settings:${detail.message?.id}`)}
          on:view:all={() => log("view:all")}
        />
      </HeaderAction>
      <HeaderGlobalAction iconDescription="Profile" icon={UserAvatar} />
    </HeaderUtilities>
  </Header>
  <Content>
    <h1>Database backups</h1>
  </Content>
{/if}
<NotificationQueue {messages} position="bottom-end" />

<p class="bx--visually-hidden" data-testid="events">{events.join(",")}</p>
