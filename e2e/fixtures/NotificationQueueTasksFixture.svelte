<script lang="ts">
  import {
    BadgeIndicator,
    Button,
    Content,
    createMessages,
    Header,
    HeaderAction,
    HeaderUtilities,
    NotificationQueue,
    NotificationsPanel,
  } from "carbon-components-svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";

  // `?low` takes low contrast toasts, `?open` opens the panel.
  const params = new URLSearchParams(location.search);
  const messages = createMessages();
  const { attention, unread } = messages;
  let isOpen = params.has("open");
  let boards = ["Sales", "Support", "Uptime"];
  let end: () => void = () => {};
  let fail: () => void = () => {};

  function remove(board: string) {
    const index = boards.indexOf(board);
    boards = boards.filter((name) => name !== board);
    messages.undoable({
      title: `Deleted: ${board}`,
      source: "Dashboards",
      commit: () => Promise.resolve(),
      undo: () => {
        boards = boards.toSpliced(index, 0, board);
      },
    });
  }

  function run() {
    const job = new Promise<void>((resolve, reject) => {
      end = resolve;
      fail = () => reject(new Error("The file is empty."));
    });
    messages
      .promise(job, {
        loading: {
          id: "import",
          title: "Importing customers.csv",
          source: "Object storage",
          progress: { text: "Reading the file" },
        },
        success: "Imported customers.csv",
        error: (reason) => ({
          title: "Import of customers.csv failed",
          subtitle: (reason as Error).message,
          needsAction: true,
          action: { label: "Try again", onClick: run },
        }),
      })
      .catch(() => {});
  }
</script>

<Header companyName="IBM" platformName="Cloud">
  <HeaderUtilities style="--ccs-header-panel-width: 22rem">
    <HeaderAction
      bind:isOpen
      anchored
      preventCloseOnClickOutside
      iconDescription="Notifications"
      icon={Notification}
      closeIcon={Notification}
    >
      <svelte:fragment slot="badge">
        {#if $attention + $unread > 0}
          <BadgeIndicator count={$attention} />
        {/if}
      </svelte:fragment>
      <NotificationsPanel {messages} />
    </HeaderAction>
  </HeaderUtilities>
</Header>
<Content>
  <h1>Dashboards</h1>
  <Button on:click={run}>Import</Button>
  <Button kind="secondary" on:click={() => end()}>End</Button>
  <Button kind="secondary" on:click={() => fail()}>Fail</Button>
  <ul>
    {#each boards as board (board)}
      <li>
        {board}
        <Button size="small" kind="ghost" on:click={() => remove(board)}>
          Delete {board}
        </Button>
      </li>
    {/each}
  </ul>
</Content>
<NotificationQueue
  {messages}
  position="bottom-end"
  toastProps={{ lowContrast: params.has("low") }}
/>
