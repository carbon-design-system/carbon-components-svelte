<script lang="ts">
  import CommentThread, {
    type CommentThreadComment,
    type CommentThreadDone,
  } from "carbon-components-svelte/CommentThread/CommentThread.svelte";
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import type { ComponentProps } from "svelte";

  export let comments: ReadonlyArray<CommentThreadComment> = [];
  export let done: CommentThreadDone | null = null;
  export let expanded = false;
  export let editingId: string | number | null | undefined = null;
  export let hideReply = false;
  export let value = "";
  export let helperText: ComponentProps<CommentThread>["helperText"] =
    undefined;
  export let asks = false;
  export let refuse = false;
  export let onEvent: (name: string, detail: unknown) => void = () => {};

  const triggers = [
    { char: "@", items: [{ id: "jw", text: "Jana" }], label: "People" },
  ];

  let asked: CommentThreadComment | null = null;

  function remove(comment: CommentThreadComment) {
    comments = comments.filter(({ id }) => id !== comment.id);
  }
</script>

<CommentThread
  {comments}
  userId="ad"
  {done}
  bind:expanded
  bind:editingId
  {hideReply}
  bind:value
  {triggers}
  {helperText}
  now={new Date("2026-12-29T10:42:00Z")}
  locale="en-GB"
  timeZone="UTC"
  on:reply={(event) => {
    if (refuse) event.preventDefault();
    onEvent("reply", event.detail);
    if (event.detail.reopens) done = null;
  }}
  on:edit={(event) => {
    if (refuse) event.preventDefault();
    onEvent("edit", event.detail);
  }}
  on:delete={({ detail }) => {
    if (asks) asked = detail.comment;
    else remove(detail.comment);
  }}
  on:retry={({ detail }) => {
    comments = comments.map((comment) =>
      comment.id === detail.comment.id
        ? { ...comment, state: "sending" }
        : comment,
    );
  }}
  on:done={() => (done = { name: "Amina Diallo", date: "2026-12-29T10:42Z" })}
  on:reopen={() => (done = null)}
/>
<Modal
  danger
  open={asked !== null}
  modalHeading="Delete the comment?"
  primaryButtonText="Delete"
  secondaryButtonText="Keep"
  on:close={() => (asked = null)}
  on:click:button--secondary={() => (asked = null)}
  on:submit={() => {
    if (asked) remove(asked);
    asked = null;
  }}
/>
