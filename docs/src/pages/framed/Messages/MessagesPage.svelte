<script>
  import {
    ContentSwitcher,
    createMessages,
    NotificationsPanel,
    Search,
    Stack,
    Switch,
  } from "carbon-components-svelte";
  import { derived, writable } from "svelte/store";

  const HOUR = 3_600_000;
  const messages = createMessages([
    {
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      source: "Database backups",
      needsAction: true,
      action: { label: "Make room", href: "#billing-archive" },
      timestamp: Date.now() - HOUR / 4,
    },
    {
      kind: "warning",
      title: "The certificate of shop.example.com ends in 6 days",
      source: "Certificates",
      needsAction: true,
      action: { label: "Renew", href: "#certificates" },
      timestamp: Date.now() - 3 * HOUR,
    },
    {
      title: "Lena Vogt gave you access to Finance Germany",
      source: "Access",
      timestamp: Date.now() - 5 * HOUR,
    },
    {
      kind: "success",
      title: "4 snapshots created",
      source: "Snapshots",
      items: ["accounts-db", "orders-db", "billing-api-01", "search"],
      read: true,
      timestamp: Date.now() - 26 * HOUR,
    },
    {
      kind: "success",
      title: "Imported customers.csv",
      subtitle: "20,000 rows",
      source: "Object storage",
      read: true,
      timestamp: Date.now() - 50 * HOUR,
    },
  ]);
  const { attention, unread } = messages;

  const search = writable("");
  const view = writable(0);

  // The panel gets the same list with fewer messages, so reading, removing
  // and solving still change the one list.
  const shown = {
    ...messages,
    subscribe: derived([messages, search, view], ([list, text, index]) => {
      const words = text.toLowerCase().split(/\s+/).filter(Boolean);
      return list.filter((message) => {
        if (index === 1 && !message.needsAction) return false;
        if (index === 2 && (message.read || message.needsAction)) return false;
        const content = [
          message.title,
          message.subtitle,
          message.source,
          ...message.items,
        ]
          .join(" ")
          .toLowerCase();
        return words.every((word) => content.includes(word));
      });
    }).subscribe,
  };

  $: isFiltered = $search.trim() !== "" || $view > 0;
</script>

<Stack gap={5} style="max-inline-size: 42rem">
  <Search
    labelText="Search notifications"
    placeholder="Search notifications"
    bind:value={$search}
  />
  <ContentSwitcher bind:selectedIndex={$view} aria-label="Show">
    <Switch text="All" />
    <Switch text="To do ({$attention})" />
    <Switch text="Unread ({$unread})" />
  </ContentSwitcher>
  <NotificationsPanel
    messages={shown}
    style="--ccs-notifications-panel-max-height: none"
    titleText="All notifications"
    markAllReadText={isFiltered ? "" : "Mark all as read"}
    emptyText={isFiltered ? "No notifications found" : "Nothing new"}
  />
</Stack>
