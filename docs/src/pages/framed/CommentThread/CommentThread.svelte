<script lang="ts">
  import { CommentThread } from "carbon-components-svelte";
  import type {
    CommentThreadComment,
    CommentThreadDone,
  } from "carbon-components-svelte/src/CommentThread/CommentThread.svelte";
  import type { ComponentProps } from "svelte";

  const people = [
    { id: "tk", text: "Tobias Kern" },
    { id: "jw", text: "Jana Wendt" },
    { id: "pn", text: "Pavel Novák" },
  ];
  const triggers = [
    { char: "@", items: people, allowSpaces: true, label: "People" },
  ];
  const me = { id: "ad", name: "Amina Diallo" };
  const list = new Intl.ListFormat("en");

  let done: CommentThreadDone | null = null;
  let comments: CommentThreadComment[] = [
    {
      id: 1,
      author: { id: "tk", name: "Tobias Kern" },
      date: "2026-12-29T09:12",
      text: "37.8 mm at the thinnest point, the right one has 40.2 mm. It won’t last until June.",
    },
    {
      id: 2,
      author: { id: "jw", name: "Jana Wendt" },
      date: "2026-12-29T09:31",
      text: "We have two on shelf B 14.",
    },
    {
      id: 3,
      author: me,
      date: "2026-12-29T09:40",
      text: "Then both, never one alone. @Pavel Novák, can you ask Rhönmilch?",
      mentions: [
        { trigger: "@", id: "pn", text: "Pavel Novák", start: 28, end: 40 },
      ],
    },
  ];

  // Someone who was mentioned before the change was told already.
  const helperText: ComponentProps<CommentThread>["helperText"] = ({
    mentions,
    comment,
  }) => {
    const told = comment?.mentions?.map(({ id }) => id) ?? [];
    const names = mentions
      .filter(({ id }) => !told.includes(id))
      .map(({ text }) => text);
    return names.length > 0
      ? `Message to ${list.format([...new Set(names)])}`
      : "";
  };
</script>

<CommentThread
  userId={me.id}
  {comments}
  {done}
  {triggers}
  {helperText}
  on:reply={({ detail }) => {
    done = null;
    comments = [
      ...comments,
      {
        id: crypto.randomUUID(),
        author: me,
        date: new Date(),
        text: detail.text,
        mentions: detail.mentions,
      },
    ];
  }}
  on:edit={({ detail: { comment, text, mentions } }) => {
    comments = comments.map((item) =>
      item.id === comment.id
        ? { ...item, text, mentions, editedAt: new Date() }
        : item,
    );
  }}
  on:delete={({ detail }) => {
    comments = comments.filter(({ id }) => id !== detail.comment.id);
  }}
  on:done={() => (done = { name: me.name, date: new Date() })}
  on:reopen={() => (done = null)}
>
  <svelte:fragment slot="about">Brake disc, front left</svelte:fragment>
</CommentThread>
