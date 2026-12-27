<script>
  import {
    Button,
    createMessages,
    NotificationsPanel,
    Stack,
  } from "carbon-components-svelte";

  const messages = createMessages();
  const id = "backup";

  const fail = {
    id,
    kind: /** @type {const} */ ("error"),
    title: "Backup of accounts-db failed",
    subtitle: "The bucket billing-archive is full. Yesterday's backup is safe.",
    source: "Database backups",
    needsAction: true,
    action: { label: "Make room", onClick: () => show(1) },
  };

  const steps = [
    { label: "It fails", run: () => messages.add(fail) },
    {
      label: "Make room",
      run: () =>
        messages.update(id, {
          kind: "info",
          title: "Making room in billing-archive",
          subtitle: undefined,
          needsAction: false,
          action: undefined,
          progress: { text: "Deleting 14 backups older than 90 days" },
        }),
    },
    {
      label: "Back up again",
      run: () =>
        messages.update(id, {
          title: "Backing up accounts-db",
          progress: { value: 62, text: "About 3 minutes left" },
        }),
    },
    {
      label: "It works",
      run: () => {
        messages.update(id, { progress: undefined });
        messages.resolve(id, {
          by: "Priya Raman",
          title: "accounts-db is backed up",
          subtitle: "14 old backups deleted, 210 GB free",
        });
      },
    },
  ];

  let step = 0;

  /** @param {number} next */
  function show(next) {
    step = next;
    steps[next].run();
  }

  function restart() {
    messages.remove(id);
    show(0);
  }

  show(0);
</script>

<Stack gap={6}>
  <NotificationsPanel {messages} style="max-inline-size: 26rem" />
  <!-- The message has the button for the first step. -->
  {#if step === steps.length - 1}
    <Button kind="secondary" on:click={restart}>Start over</Button>
  {:else if step > 0}
    <Button on:click={() => show(step + 1)}>{steps[step + 1].label}</Button>
  {/if}
</Stack>
