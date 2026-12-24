<script>
  import {
    Button,
    ButtonSet,
    createMessages,
    NotificationQueue,
    Stack,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListHead,
    StructuredListRow,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const messages = createMessages();
  const { attention, unread } = messages;

  let timer;
  let count = 0;

  function fail() {
    messages.add({
      key: "backup",
      kind: "error",
      title: "Backup of accounts-db failed",
      subtitle: "The bucket billing-archive is full.",
      source: "Database backups",
      needsAction: true,
      action: { label: "Make room" },
    });
  }

  function importFile() {
    clearInterval(timer);
    let value = 0;
    const id = messages.add({
      key: "import",
      kind: "info",
      title: "Importing customers.csv",
      source: "Object storage",
      progress: { value },
    });
    timer = setInterval(() => {
      value += 5;
      if (value < 100) {
        messages.update(id, { progress: { value } });
        return;
      }
      clearInterval(timer);
      messages.update(id, {
        kind: "success",
        title: "Imported customers.csv",
        progress: undefined,
      });
    }, 500);
  }

  function restart() {
    count += 1;
    messages.add({
      key: "restart",
      kind: "success",
      item: `web-${count}`,
      title: (items) =>
        items.length === 1
          ? `${items[0]} restarted`
          : `${items.length} instances restarted`,
      source: "Instances",
    });
  }

  function solve(id) {
    messages.resolve(id, {
      by: "Priya Raman",
      title: "accounts-db is backed up",
      subtitle: undefined,
    });
  }

  onMount(() => () => clearInterval(timer));
</script>

<NotificationQueue {messages} position="bottom-end" />

<Stack gap={6}>
  <ButtonSet>
    <Button kind="tertiary" on:click={fail}>Fail a backup</Button>
    <Button kind="tertiary" on:click={importFile}>Import a file</Button>
    <Button kind="tertiary" on:click={restart}>Restart an instance</Button>
  </ButtonSet>

  <p>{$attention} need attention, {$unread} unread</p>

  <StructuredList condensed>
    <StructuredListHead>
      <StructuredListRow head>
        <StructuredListCell head>Message</StructuredListCell>
        <StructuredListCell head>Source</StructuredListCell>
        <StructuredListCell head>State</StructuredListCell>
      </StructuredListRow>
    </StructuredListHead>
    <StructuredListBody>
      {#each $messages as message (message.id)}
        <StructuredListRow>
          <StructuredListCell>{message.title}</StructuredListCell>
          <StructuredListCell>{message.source}</StructuredListCell>
          <StructuredListCell>
            {#if message.needsAction}
              <Button
                size="small"
                kind="ghost"
                on:click={() => solve(message.id)}
              >
                Solve
              </Button>
            {:else if message.progress}
              {message.progress.value}%
            {:else if message.resolved}
              Solved by {message.resolved.by}
            {:else if message.read}
              Read
            {:else}
              <Button
                size="small"
                kind="ghost"
                on:click={() => messages.markRead(message.id)}
              >
                Mark as read
              </Button>
            {/if}
          </StructuredListCell>
        </StructuredListRow>
      {/each}
    </StructuredListBody>
  </StructuredList>
</Stack>
