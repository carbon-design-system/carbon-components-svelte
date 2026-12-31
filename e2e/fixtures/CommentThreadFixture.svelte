<script lang="ts">
  import { CommentThread, Modal } from "carbon-components-svelte";
  import type {
    CommentThreadComment,
    CommentThreadDone,
  } from "carbon-components-svelte/CommentThread/CommentThread.svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const amina = { id: "ad", name: "Amina Diallo" };
  const tobias = { id: "tk", name: "Tobias Kern" };
  const jana = { id: "jw", name: "Jana Wendt" };
  const pavel = { id: "pn", name: "Pavel Novák" };
  const maximiliane = {
    id: "mw",
    name: "Maximiliane Wolfeschlegelstein-Hausenberger",
  };
  const triggers = [
    {
      char: "@",
      items: [tobias, jana, pavel].map(({ id, name }) => ({ id, text: name })),
      allowSpaces: true,
      label: "People",
    },
  ];
  const time = {
    now: new Date("2026-12-29T10:42:00Z"),
    locale: "en-GB",
    timeZone: "UTC",
  };
  const ask =
    "Then both, never one alone. @Pavel Novák, can you ask Rhönmilch?";
  const pavelInAsk = {
    trigger: "@",
    id: "pn",
    text: "Pavel Novák",
    start: 28,
    end: 40,
  };

  let disc: CommentThreadComment[] = [
    {
      id: "d1",
      author: tobias,
      date: "2026-12-29T09:12:00Z",
      text: "37.8 mm at the thinnest point, the right one has 40.2 mm. It won’t last until June.",
    },
    {
      id: "d2",
      author: jana,
      date: "2026-12-29T09:31:00Z",
      text: "We have two on shelf B 14.",
    },
  ];
  let doneAt: CommentThreadDone | null = null;
  let sent = "";
  let asked: CommentThreadComment | null = null;
  const own: CommentThreadComment = {
    id: "d3",
    author: amina,
    date: "2026-12-29T09:40:00Z",
    text: ask,
    mentions: [pavelInAsk],
    editedAt: "2026-12-29T09:41:00Z",
  };
  const tire: CommentThreadComment[] = [
    {
      id: "l1",
      author: tobias,
      date: "2026-12-28T15:02:00Z",
      text: "Outer tire, rear right: 3.1 mm. The law says 1.6 mm, Rhönmilch says 3 mm.",
    },
    {
      id: "l2",
      author: pavel,
      date: "2026-12-28T15:20:00Z",
      text: "They drive in the Rhön all winter.",
    },
    {
      id: "l3",
      author: jana,
      date: "2026-12-28T15:44:00Z",
      text: "Four of the same type would come on Monday.",
    },
    {
      id: "l4",
      author: tobias,
      date: "2026-12-29T08:20:00Z",
      text: "It can go another 8,000 km.",
    },
    {
      id: "l5",
      author: pavel,
      date: "2026-12-29T08:44:00Z",
      text: "That’s six weeks for them.",
    },
    {
      id: "l6",
      author: amina,
      date: "2026-12-29T09:02:00Z",
      text: "Order them, and we change all four in January.",
    },
  ];
  const done = { name: "Pavel Novák", date: "2026-12-29T10:20:00Z" };

  /** People that a change mentions for the first time. */
  function helperText({
    mentions,
    comment,
  }: {
    mentions: ReadonlyArray<{ id: string | number; text: string }>;
    comment?: CommentThreadComment;
  }) {
    const told = comment?.mentions?.map(({ id }) => id) ?? [];
    const names = mentions
      .filter(({ id }) => !told.includes(id))
      .map(({ text }) => text);
    return names.length > 0 ? `Message to ${names.join(" and ")}` : "";
  }
</script>

<div class="cases">
  <div data-testid="open">
    <CommentThread
      userId="ad"
      comments={disc}
      done={doneAt}
      {triggers}
      {helperText}
      {...time}
      on:reply={({ detail }) => {
        doneAt = null;
        sent = detail.text;
        disc = [
          ...disc,
          {
            id: `n${disc.length}`,
            author: amina,
            date: time.now,
            text: detail.text,
            mentions: detail.mentions,
          },
        ];
      }}
      on:edit={({ detail }) => {
        disc = disc.map((comment) =>
          comment === detail.comment
            ? { ...comment, text: detail.text, mentions: detail.mentions }
            : comment,
        );
      }}
      on:delete={({ detail }) => (asked = detail.comment)}
      on:done={() => (doneAt = { name: amina.name, date: time.now })}
      on:reopen={() => (doneAt = null)}
    >
      <svelte:fragment slot="about">Brake disc, front left</svelte:fragment>
    </CommentThread>
  </div>
  <div data-testid="many">
    <CommentThread userId="ad" comments={tire} {...time} />
  </div>
  <div data-testid="failed">
    <CommentThread
      userId="ad"
      comments={[
        ...disc.slice(0, 2),
        { ...own, state: "failed" },
        { ...own, id: "d4", text: "And the pads?", state: "sending" },
      ]}
      {...time}
    />
  </div>
  <div data-testid="edit">
    <CommentThread
      userId="ad"
      comments={[disc[1], own]}
      editingId="d3"
      {triggers}
      {helperText}
      {...time}
    />
  </div>
  <div data-testid="done">
    <CommentThread userId="ad" comments={tire} {done} {...time}>
      <svelte:fragment slot="about">
        Tire, rear right, outer, with the tread that wore down on one side
      </svelte:fragment>
    </CommentThread>
  </div>
  <div data-testid="answer">
    <CommentThread
      userId="ad"
      comments={tire.slice(3)}
      {done}
      expanded
      value="The dealer has only two left."
      {...time}
    />
  </div>
  <div data-testid="deleted">
    <CommentThread
      userId="ad"
      comments={[
        { ...disc[0], deleted: true },
        { ...disc[1], author: maximiliane },
      ]}
      {...time}
    />
  </div>
  <div data-testid="empty">
    <CommentThread userId="ad" comments={[]} {...time} />
  </div>
  <div data-testid="shown">
    <CommentThread
      userId="ad"
      comments={tire.slice(3)}
      {done}
      expanded
      {...time}
    />
  </div>
</div>
<output data-testid="log">{sent}</output>
<Modal
  danger
  open={asked !== null}
  modalHeading="Delete the comment?"
  primaryButtonText="Delete"
  secondaryButtonText="Keep"
  on:close={() => (asked = null)}
  on:click:button--secondary={() => (asked = null)}
  on:submit={() => {
    disc = disc.filter((comment) => comment !== asked);
    asked = null;
  }}
/>

<style>
  .cases {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
    padding: 1rem;
  }
</style>
