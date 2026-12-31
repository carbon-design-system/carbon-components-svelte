<script lang="ts">
  import {
    CommentThread,
    createCommentThread,
    InlineNotification,
    Stack,
    Toggle,
  } from "carbon-components-svelte";

  const user = { id: "ad", name: "Amina Diallo" };

  let connected = true;
  let error = "";

  const failed = {
    reply: "",
    edit: "",
    delete: "The comment wasn't deleted",
    done: "The thread is still open",
    reopen: "The thread is still done",
  };

  // Your requests. They throw when they fail.
  async function save() {
    error = "";
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (!connected) throw new Error("No connection");
  }

  const thread = createCommentThread({
    user,
    comments: [
      {
        id: "1",
        author: { id: "pn", name: "Pavel Novák" },
        date: "2026-12-29T08:44",
        text: "Can the truck leave at 17:00?",
      },
      {
        id: "2",
        author: user,
        date: "2026-12-29T08:50",
        text: "Yes, if the discs are on by three.",
      },
    ],
    onReply: save,
    onEdit: save,
    onDelete: save,
    onDone: save,
    onReopen: save,
    onError: ({ action }) => (error = failed[action]),
  });
  const { editingId } = thread;
</script>

<Stack gap={6}>
  <Toggle
    size="sm"
    labelText="Connection"
    labelA="Off"
    labelB="On"
    bind:toggled={connected}
  />
  <CommentThread
    userId={user.id}
    comments={$thread.comments}
    done={$thread.done}
    bind:editingId={$editingId}
    on:reply={thread.reply}
    on:edit={thread.edit}
    on:delete={thread.delete}
    on:retry={thread.retry}
    on:done={thread.done}
    on:reopen={thread.reopen}
  />
  {#if error}
    <InlineNotification
      lowContrast
      title={error}
      subtitle="Check the connection and try again."
      on:close={() => (error = "")}
    />
  {/if}
</Stack>
