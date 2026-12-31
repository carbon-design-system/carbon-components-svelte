<script lang="ts">
  import CommentThread from "carbon-components-svelte/CommentThread/CommentThread.svelte";
  import type { CommentThreadStore } from "../../src/CommentThread/create-comment-thread.js";

  export let thread: CommentThreadStore;

  const { editingId } = thread;
</script>

<CommentThread
  userId="ad"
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
