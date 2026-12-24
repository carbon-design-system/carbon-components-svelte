<script>
  import {
    Button,
    createMessages,
    NotificationQueue,
    NotificationsPanel,
    Stack,
  } from "carbon-components-svelte";

  const messages = createMessages();
  let runs = 0;

  // In place of your server. Every other time it fails.
  async function upload() {
    runs += 1;
    const fails = runs % 2 === 1;
    await new Promise((resolve) => setTimeout(resolve, 7000));
    if (fails) throw new Error("The connection was lost.");
    return { rows: "20,000" };
  }

  async function importFile() {
    try {
      await messages.promise(upload(), {
        loading: {
          id: "import",
          title: "Importing customers.csv",
          source: "Object storage",
        },
        success: ({ rows }) => ({
          title: "Imported customers.csv",
          subtitle: `${rows} rows`,
        }),
        error: (reason) => ({
          title: "Import of customers.csv failed",
          subtitle: reason instanceof Error ? reason.message : undefined,
          needsAction: true,
          action: { label: "Try again", onClick: importFile },
        }),
      });
    } catch {
      // The message says it.
    }
  }
</script>

<NotificationQueue {messages} position="bottom-end" />

<Stack gap={6}>
  <Button on:click={importFile}>Import a file</Button>
  <NotificationsPanel {messages} style="max-inline-size: 22rem" />
</Stack>
