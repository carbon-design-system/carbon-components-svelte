<script lang="ts">
  import {
    CommentThread,
    ContentSwitcher,
    Switch,
    TextAnnotations,
  } from "carbon-components-svelte";
  import type { CommentThreadComment } from "carbon-components-svelte/src/CommentThread/CommentThread.svelte";
  import type { TextAnnotation } from "carbon-components-svelte/src/TextAnnotations/TextAnnotations.svelte";

  type Thread = TextAnnotation & { comments: CommentThreadComment[] };

  const now = new Date("2026-12-29T10:42");
  const versions = [
    [
      "Kestner picks up the parts by 18:00 and delivers them by 07:00 on the next working day.",
      "Each invoice is paid within thirty days after it arrives.",
    ],
    [
      "Kestner picks up the parts by 18:00.",
      "Each invoice is paid within forty-five days after it arrives.",
    ],
  ];

  let selectedIndex = 1;
  let threads: Thread[] = [
    {
      id: "hour",
      quote: "by 07:00 on the next working day",
      range: { start: 54, end: 86 },
      prefix: "s by 18:00 and delivers them ",
      suffix: ". Each invoice is paid within",
      comments: [
        {
          id: 1,
          author: { id: "jw", name: "Jonas Weber" },
          date: "2026-12-22T14:10",
          text: "The Leipzig shift starts at 06:00. Can they do 05:30?",
        },
      ],
    },
    {
      id: "days",
      quote: "within thirty days",
      range: { start: 109, end: 127 },
      prefix: "Each invoice is paid ",
      suffix: " after it arrives.",
      comments: [
        {
          id: 2,
          author: { id: "lv", name: "Lena Vogt" },
          date: "2026-12-28T16:12",
          text: "Our terms are forty-five days since October.",
        },
      ],
    },
  ];
</script>

<ContentSwitcher bind:selectedIndex>
  <Switch text="Version 4" />
  <Switch text="Version 5" />
</ContentSwitcher>
<div class="page">
  <TextAnnotations
    labelText="Transport contract"
    annotations={threads}
    open
    readonly
    goneText="This text is no longer in the contract"
    on:reanchor={({ detail }) => {
      threads = threads.map((thread) => ({
        ...thread,
        ...detail.changes.find(({ id }) => id === thread.id),
      }));
    }}
  >
    <div class="contract">
      {#each versions[selectedIndex] as text (text)}
        <p>{text}</p>
      {/each}
    </div>
    <svelte:fragment slot="thread" let:annotation let:active>
      <CommentThread comments={annotation.comments} hideReply={!active} {now} />
    </svelte:fragment>
  </TextAnnotations>
</div>

<style>
  .page {
    block-size: 24rem;
    border: 1px solid var(--cds-border-subtle);
    margin-block-start: 1rem;
  }

  .contract {
    padding: 1.5rem 1rem;
    max-inline-size: 36rem;
  }

  p {
    line-height: 1.75rem;
    margin-block-end: 1rem;
  }
</style>
