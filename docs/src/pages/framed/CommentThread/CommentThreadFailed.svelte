<script lang="ts">
  import { CommentThread } from "carbon-components-svelte";
  import type { CommentThreadComment } from "carbon-components-svelte/src/CommentThread/CommentThread.svelte";

  const me = { id: "ad", name: "Amina Diallo" };

  let comments: CommentThreadComment[] = [
    {
      id: 1,
      author: { id: "pn", name: "Pavel Novák" },
      date: "2026-12-29T08:44",
      text: "Can the truck leave at 17:00?",
    },
    {
      id: 2,
      author: me,
      date: "2026-12-29T08:50",
      text: "Yes, if the discs are on by three.",
      state: "failed",
    },
  ];

  function send(comment: CommentThreadComment) {
    const others = comments.filter(({ id }) => id !== comment.id);
    comments = [...others, { ...comment, state: "sending" }];
    // Your request. Set the state to "failed" when it fails.
    setTimeout(() => {
      comments = comments.map((item) =>
        item.id === comment.id
          ? { ...item, state: undefined, date: new Date() }
          : item,
      );
    }, 1000);
  }
</script>

<CommentThread
  userId={me.id}
  {comments}
  on:retry={({ detail }) => send(detail.comment)}
  on:reply={({ detail }) =>
    send({
      id: crypto.randomUUID(),
      author: me,
      date: new Date(),
      text: detail.text,
      mentions: detail.mentions,
    })}
/>
