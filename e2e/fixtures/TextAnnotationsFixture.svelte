<script lang="ts">
  import {
    Button,
    CommentThread,
    TextAnnotations,
  } from "carbon-components-svelte";
  import type {
    CommentThreadComment,
    CommentThreadDone,
  } from "carbon-components-svelte/CommentThread/CommentThread.svelte";
  import type {
    TextAnnotation,
    TextAnnotationChange,
  } from "carbon-components-svelte/TextAnnotations/TextAnnotations.svelte";

  type Thread = TextAnnotation & {
    done?: CommentThreadDone | null;
    comments: CommentThreadComment[];
  };

  const params = new URLSearchParams(window.location.search);
  const dir = params.has("rtl") ? "rtl" : undefined;
  const height = params.get("height") ?? "100vh";

  const [priya, lena, jonas, amara] = [
    "Priya Raman",
    "Lena Vogt",
    "Jonas Weber",
    "Amara Okafor",
  ].map((name) => ({ id: name, name }));

  let count = 0;
  const comment = (
    author: CommentThreadComment["author"],
    at: string,
    text: string,
  ): CommentThreadComment => ({
    id: ++count,
    author,
    date: `2026-12-${at}:00Z`,
    text,
  });

  const CONTRACT: Array<[string, string[]]> = [
    [
      "1. What is delivered",
      [
        "Kestner Logistik GmbH moves parts between the plants in Hamburg, Leipzig and Verona. It picks them up by 18:00 and delivers them by 07:00 on the next working day.",
      ],
    ],
    [
      "2. Price and payment",
      [
        "Tidewell Energy pays €1.2 million a year, in twelve equal parts. Each invoice is paid within thirty days after it arrives.",
        "The price holds for three years. A change of the road toll changes it by the same amount.",
      ],
    ],
    [
      "3. Delays",
      [
        "When a delivery is more than two hours late, Tidewell Energy pays 10% less for it. This doesn’t count when a road is closed or the weather is extreme.",
      ],
    ],
    [
      "4. Damage",
      [
        "Kestner Logistik pays for damaged parts up to €40,000 for each delivery. Tidewell Energy reports damage within three working days.",
      ],
    ],
    [
      "5. End",
      [
        "Each side can end this contract six months before the end of a year, in writing.",
      ],
    ],
  ];
  const TEXT = CONTRACT.flatMap(([title, paragraphs]) => [
    title,
    ...paragraphs,
  ]).join("\n");

  const at = (quote: string) => {
    const start = TEXT.indexOf(quote);
    const end = start + quote.length;
    return {
      quote,
      range: { start, end },
      prefix: TEXT.slice(Math.max(0, start - 32), start),
      suffix: TEXT.slice(end, end + 32),
    };
  };

  let isSecond = params.has("second");
  let activeId: Thread["id"] | null = params.get("active");
  let reports: TextAnnotationChange[][] = [];

  let threads: Thread[] = [
    {
      id: "years",
      ...at("three years"),
      done: { name: lena.name, date: "2026-12-21T09:20:00Z" },
      comments: [
        comment(lena, "19T10:00", "Three years, or two with an option?"),
        comment(
          priya,
          "21T09:15",
          "Three. The toll is the only thing that moves.",
        ),
      ],
    },
    {
      id: "price",
      ...at("€1.2 million"),
      comments: [
        comment(
          amara,
          "29T09:20",
          "Does this include the fuel surcharge? Last year it was 4% on top.",
        ),
      ],
    },
    {
      id: "parts",
      ...at("€1.2 million a year, in twelve equal parts"),
      comments: [
        comment(lena, "29T09:45", "Four parts would save us eight invoices."),
      ],
    },
    {
      id: "hour",
      ...at("by 07:00 on the next working day"),
      comments: [
        comment(
          jonas,
          "22T14:10",
          "The Leipzig shift starts at 06:00. Can they do 05:30?",
        ),
        comment(lena, "22T15:02", "Only from Hamburg."),
      ],
    },
    {
      id: "days",
      ...at("within thirty days"),
      comments: [
        comment(
          lena,
          "28T16:12",
          "Our terms are forty-five days since October.",
        ),
        comment(jonas, "28T17:40", "They accepted that in the last one."),
        comment(priya, "29T08:05", "I asked them. They answer today."),
      ],
    },
    {
      id: "plants",
      ...at("Hamburg, Leipzig and Verona"),
      comments: [
        comment(jonas, "28T11:02", "Verona starts in March, not in January."),
        comment(lena, "28T13:30", "Then it needs its own date."),
      ],
    },
  ];
  if (params.has("none")) threads = [];

  // The text or the comments can come after the page.
  const late = params.get("late");
  let hasText = late !== "text" && late !== "manual";
  if (late === "threads") {
    const all = threads;
    threads = [];
    window.setTimeout(() => {
      threads = all;
    }, 100);
  } else if (late === "manual") {
    window.addEventListener("text", () => {
      hasText = true;
    });
  } else if (late === "text") {
    window.setTimeout(() => {
      hasText = true;
    }, 100);
  }

  $: doc = isSecond
    ? CONTRACT.map(([title, paragraphs]): [string, string[]] => [
        title,
        paragraphs.map((text) =>
          text
            .replace("within thirty days", "within forty-five days")
            .replace(" and delivers them by 07:00 on the next working day", ""),
        ),
      ])
    : CONTRACT;

  function change(id: Thread["id"], next: Partial<Thread>) {
    threads = threads.map((thread) =>
      thread.id === id ? { ...thread, ...next } : thread,
    );
  }
</script>

<div class="page" {dir} style:block-size={height}>
  <div class="actions">
    <Button
      size="small"
      kind="tertiary"
      on:click={() => {
        isSecond = !isSecond;
      }}>Other version</Button
    >
    <Button
      size="small"
      kind="tertiary"
      on:click={() => {
        activeId = "days";
      }}>Go to payment</Button
    >
  </div>
  <TextAnnotations
    annotations={threads}
    bind:activeId
    labelText="Contract"
    goneText="This text is no longer in the contract"
    readonly={params.has("readonly")}
    helperText={() => "Only Tidewell Energy reads this"}
    on:comment={(event) => {
      const { text, mentions, ...anchor } = event.detail;
      if (params.has("refuse")) {
        event.preventDefault();
        return;
      }
      threads = [
        ...threads,
        {
          id: `new-${threads.length}`,
          ...anchor,
          comments: [{ ...comment(priya, "29T10:42", text), mentions }],
        },
      ];
    }}
    on:reanchor={({ detail }) => {
      reports = [...reports, detail.changes];
    }}
  >
    {#if hasText}
      <div class="contract">
        {#each doc as [title, paragraphs] (title)}
          <h2>{title}</h2>
          {#each paragraphs as text}
            <p>{text}</p>
          {/each}
        {/each}
        <p>See the <a href="#annex">annex</a>.</p>
      </div>
    {/if}
    <svelte:fragment slot="thread" let:annotation let:active>
      <CommentThread
        comments={annotation.comments}
        done={annotation.done}
        hideReply={!active}
        userId={priya.id}
        now={new Date("2026-12-29T10:42:00Z")}
        locale="en-GB"
        timeZone="UTC"
        labelText="Comments on {annotation.quote}"
        helperText={() => "Only Tidewell Energy reads this"}
        on:done={() =>
          change(annotation.id, {
            done: { name: priya.name, date: "2026-12-29T10:42:00Z" },
          })}
        on:reopen={() => change(annotation.id, { done: null })}
        on:reply={({ detail }) =>
          change(annotation.id, {
            done: null,
            comments: [
              ...annotation.comments,
              comment(priya, "29T10:42", detail.text),
            ],
          })}
      />
    </svelte:fragment>
  </TextAnnotations>
</div>
<output hidden data-testid="reports">{JSON.stringify(reports)}</output>

<style>
  :global(body) {
    margin: 0;
  }

  .page {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
  }

  .contract {
    box-sizing: border-box;
    padding: 2rem;
    margin-inline: auto;
    max-inline-size: 40rem;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    border-block-end: 1px solid var(--cds-border-subtle);
    padding: 0.5rem 1rem;
  }

  h2 {
    margin-block: 2rem 0.5rem;
    font-size: 1.25rem;
    font-weight: 400;
  }

  p {
    line-height: 1.75rem;
    margin-block-end: 1rem;
  }
</style>
