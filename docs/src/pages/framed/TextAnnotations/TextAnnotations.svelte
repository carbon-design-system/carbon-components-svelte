<script lang="ts">
  import { CommentThread, TextAnnotations } from "carbon-components-svelte";
  import type {
    CommentThreadComment,
    CommentThreadDone,
  } from "carbon-components-svelte/src/CommentThread/CommentThread.svelte";
  import type { TextAnnotation } from "carbon-components-svelte/src/TextAnnotations/TextAnnotations.svelte";

  type Thread = TextAnnotation & {
    done?: CommentThreadDone | null;
    comments: CommentThreadComment[];
  };

  // Leave `now` out to use the clock.
  const now = new Date("2026-12-29T10:42");
  const me = { id: "pr", name: "Priya Raman" };
  const lena = { id: "lv", name: "Lena Vogt" };
  const jonas = { id: "jw", name: "Jonas Weber" };
  const amara = { id: "ao", name: "Amara Okafor" };

  let activeId: string | number | null = "days";
  let threads: Thread[] = [
    {
      id: "plants",
      quote: "Hamburg, Leipzig and Verona",
      range: { start: 63, end: 90 },
      prefix: "s parts between the plants in ",
      suffix: ". It picks them up by 18:00.",
      comments: [
        {
          id: 1,
          author: jonas,
          date: "2026-12-28T11:02",
          text: "Verona starts in March, not in January.",
        },
        {
          id: 2,
          author: lena,
          date: "2026-12-28T13:30",
          text: "Then it needs its own date.",
        },
      ],
    },
    {
      id: "parts",
      quote: "€1.2 million a year, in twelve equal parts",
      range: { start: 161, end: 203 },
      prefix: "Tidewell Energy pays ",
      suffix: ". Each invoice is paid within",
      comments: [
        {
          id: 3,
          author: lena,
          date: "2026-12-29T09:45",
          text: "Four parts would save us eight invoices.",
        },
      ],
    },
    {
      id: "price",
      quote: "€1.2 million",
      range: { start: 161, end: 173 },
      prefix: "Tidewell Energy pays ",
      suffix: " a year, in twelve equal parts",
      comments: [
        {
          id: 4,
          author: amara,
          date: "2026-12-29T09:20",
          text: "Does this include the fuel surcharge? Last year it was 4% on top.",
        },
      ],
    },
    {
      id: "days",
      quote: "within thirty days",
      range: { start: 226, end: 244 },
      prefix: "ual parts. Each invoice is paid ",
      suffix: " after it arrives.",
      comments: [
        {
          id: 5,
          author: lena,
          date: "2026-12-28T16:12",
          text: "Our terms are forty-five days since October.",
        },
        {
          id: 6,
          author: me,
          date: "2026-12-29T08:05",
          text: "I asked them. They answer today.",
        },
      ],
    },
    {
      id: "years",
      quote: "three years",
      range: { start: 283, end: 294 },
      prefix: "The price holds for ",
      suffix: ". A change of the road toll",
      done: { name: lena.name, date: "2026-12-21T09:20" },
      comments: [
        {
          id: 7,
          author: lena,
          date: "2026-12-19T10:00",
          text: "Three years, or two with an option?",
        },
        {
          id: 8,
          author: me,
          date: "2026-12-21T09:15",
          text: "Three. The toll is the only thing that moves.",
        },
      ],
    },
  ];

  function change(id: Thread["id"], next: Partial<Thread>) {
    threads = threads.map((thread) =>
      thread.id === id ? { ...thread, ...next } : thread,
    );
  }
</script>

<div class="page">
  <TextAnnotations
    labelText="Transport contract"
    annotations={threads}
    bind:activeId
    goneText="This text is no longer in the contract"
    on:comment={({ detail }) => {
      const { text, mentions, ...anchor } = detail;
      threads = [
        ...threads,
        {
          id: crypto.randomUUID(),
          ...anchor,
          comments: [
            { id: crypto.randomUUID(), author: me, date: now, text, mentions },
          ],
        },
      ];
    }}
    on:reanchor={({ detail }) => {
      for (const { id, ...anchor } of detail.changes) change(id, anchor);
    }}
  >
    <div class="contract">
      <h3>1. What is delivered</h3>
      <p>
        Kestner moves parts between the plants in Hamburg, Leipzig and Verona.
        It picks them up by 18:00.
      </p>
      <h3>2. Price and payment</h3>
      <p>
        Tidewell Energy pays €1.2 million a year, in twelve equal parts. Each
        invoice is paid within thirty days after it arrives.
      </p>
      <p>
        The price holds for three years. A change of the road toll changes it by
        the same amount.
      </p>
    </div>
    <svelte:fragment slot="thread" let:annotation let:active>
      <CommentThread
        comments={annotation.comments}
        done={annotation.done}
        hideReply={!active}
        userId={me.id}
        {now}
        on:reply={({ detail }) =>
          change(annotation.id, {
            done: null,
            comments: [
              ...annotation.comments,
              {
                id: crypto.randomUUID(),
                author: me,
                date: now,
                text: detail.text,
              },
            ],
          })}
        on:edit={({ detail }) =>
          change(annotation.id, {
            comments: annotation.comments.map((comment) =>
              comment.id === detail.comment.id
                ? { ...comment, text: detail.text, editedAt: now }
                : comment,
            ),
          })}
        on:done={() =>
          change(annotation.id, { done: { name: me.name, date: now } })}
        on:reopen={() => change(annotation.id, { done: null })}
      />
    </svelte:fragment>
  </TextAnnotations>
</div>

<style>
  .page {
    block-size: 32rem;
    border: 1px solid var(--cds-border-subtle);
  }

  .contract {
    box-sizing: border-box;
    padding: 2rem 1rem;
    margin-inline: auto;
    max-inline-size: 36rem;
  }

  h3 {
    margin-block-end: 0.5rem;
    font-size: 1.25rem;
    line-height: 1.75rem;
    font-weight: 400;
  }

  p {
    line-height: 1.75rem;
    margin-block-end: 1rem;
  }
</style>
