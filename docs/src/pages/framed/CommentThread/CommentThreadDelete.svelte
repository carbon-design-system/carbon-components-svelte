<script>
  import { CommentThread, Modal } from "carbon-components-svelte";

  let asked = null;
  let comments = [
    {
      id: 1,
      author: { id: "ad", name: "Amina Diallo" },
      date: "2026-12-28T15:02",
      text: "Do we change the tires with the discs?",
    },
    {
      id: 2,
      author: { id: "pn", name: "Pavel Novák" },
      date: "2026-12-28T15:20",
      text: "They drive in the Rhön all winter.",
    },
    {
      id: 3,
      author: { id: "ad", name: "Amina Diallo" },
      date: "2026-12-29T09:02",
      text: "Order them, and we change all four in January.",
    },
  ];

  function remove() {
    // The first comment leaves a line, so the replies still make sense.
    comments =
      comments[0].id === asked.id
        ? comments.map((item) =>
            item.id === asked.id ? { ...item, deleted: true } : item,
          )
        : comments.filter(({ id }) => id !== asked.id);
    asked = null;
  }
</script>

<CommentThread
  userId="ad"
  {comments}
  on:delete={({ detail }) => (asked = detail.comment)}
/>

<Modal
  danger
  size="xs"
  open={asked !== null}
  modalHeading="Delete the comment?"
  primaryButtonText="Delete"
  secondaryButtonText="Keep"
  on:click:button--secondary={() => (asked = null)}
  on:close={() => (asked = null)}
  on:submit={remove}
>
  <p>Nobody can read it any more, and you can’t bring it back.</p>
</Modal>
