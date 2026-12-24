<script>
  import {
    Button,
    createMessages,
    NotificationQueue,
    NotificationsPanel,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListRow,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const messages = createMessages();
  // In place of your server.
  const save = () => new Promise((resolve) => setTimeout(resolve, 500));

  let boards = ["Sales", "Support", "Uptime", "Costs"];
  const buttons = {};

  async function focus(board) {
    await tick();
    buttons[board]?.focus();
  }

  function restore(board, index) {
    boards = [...boards.slice(0, index), board, ...boards.slice(index)];
  }

  async function remove(board) {
    const index = boards.indexOf(board);
    boards = boards.filter((name) => name !== board);
    focus(boards[index] ?? boards[index - 1]);
    try {
      await messages.undoable({
        title: `Deleted: ${board}`,
        source: "Dashboards",
        commit: save,
        undo: async () => {
          await save();
          restore(board, index);
          focus(board);
        },
        error: `${board} is not deleted`,
        undoError: `${board} is still deleted`,
      });
    } catch {
      restore(board, index);
    }
  }
</script>

<NotificationQueue {messages} position="bottom-end" />

<StructuredList condensed>
  <StructuredListBody>
    {#each boards as board (board)}
      <StructuredListRow>
        <StructuredListCell>{board}</StructuredListCell>
        <StructuredListCell>
          <Button
            bind:ref={buttons[board]}
            size="small"
            kind="ghost"
            aria-label="Delete {board}"
            on:click={() => remove(board)}
          >
            Delete
          </Button>
        </StructuredListCell>
      </StructuredListRow>
    {/each}
  </StructuredListBody>
</StructuredList>

<NotificationsPanel {messages} style="max-inline-size: 22rem" />
