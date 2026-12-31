<script lang="ts">
  import {
    Button,
    Checkbox,
    DiffViewer,
    TextArea,
    UserAvatar,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { poolAfter, poolBefore } from "./diff-viewer-texts";

  type Note = {
    id: string;
    side: "old" | "new";
    number: number;
    comments?: { name: string; time: string; text: string }[];
  };

  const query = new URLSearchParams(location.search);

  const kofi = "Kofi Mensah";
  const mei = "Mei Tanaka";
  const threads: Record<string, Note> = {
    socket: {
      id: "socket",
      side: "new",
      number: 15,
      comments: [
        {
          name: kofi,
          time: "11:01",
          text: "ledger-writer needs this too. It only came back because it redials.",
        },
        { name: mei, time: "11:02", text: "#2319, right after this one." },
      ],
    },
    was: {
      id: "was",
      side: "old",
      number: 14,
      comments: [
        {
          name: kofi,
          time: "11:04",
          text: "Thirty was the default of the pool. Nobody chose it.",
        },
      ],
    },
    is: {
      id: "is",
      side: "new",
      number: 17,
      comments: [
        {
          name: mei,
          time: "11:06",
          text: "The balancer drops a connection after 15 minutes, so 10 leaves room.",
        },
      ],
    },
    hidden: {
      id: "hidden",
      side: "new",
      number: 25,
      comments: [{ name: kofi, time: "11:09", text: "Same in the tests?" }],
    },
    form: { id: "form", side: "new", number: 34 },
  };

  let sideBySide = query.get("view") !== "one";
  const wrapText = query.has("wrap");
  const newText = query.has("long")
    ? poolAfter.replace(
        "ofSeconds(3);",
        "ofSeconds(3); // as long as the slowest reservation of the last 30 days",
      )
    : poolAfter;
  let notes = (query.get("notes") ?? "socket,was,is,form")
    .split(",")
    .flatMap((id) => (threads[id] ? [threads[id]] : []));

  const add = (id: string) => (notes = [...notes, threads[id]]);
  const remove = (id: string) =>
    (notes = notes.filter((note) => note.id !== id));
</script>

<DiffViewer
  data-testid="diff"
  fileName="src/main/java/settlement/LedgerPool.java"
  oldText={poolBefore}
  {newText}
  highlight={tokenize}
  language="ts"
  details={notes}
  {sideBySide}
  {wrapText}
>
  <div slot="actions">
    <Checkbox labelText="Side by side" bind:checked={sideBySide} />
  </div>
  <svelte:fragment slot="details" let:item>
    <div class="note">
      {#each item.comments ?? [] as comment}
        <div class="comment">
          <UserAvatar size="sm" name={comment.name} tooltipText="" />
          <div>
            <strong>{comment.name}</strong>
            <span class="time">{comment.time}</span>
            <p>{comment.text}</p>
          </div>
        </div>
      {/each}
      {#if item.comments}
        <Button kind="ghost" size="small" on:click={() => remove(item.id)}>
          Resolve
        </Button>
      {:else}
        <TextArea
          labelText="Comment"
          rows={2}
          placeholder="What should change?"
        />
        <div class="buttons">
          <Button kind="ghost" size="small" on:click={() => remove(item.id)}>
            Cancel
          </Button>
          <Button size="small">Comment</Button>
        </div>
      {/if}
    </div>
  </svelte:fragment>
</DiffViewer>
{#if query.has("controls")}
  <Button on:click={() => add("hidden")}>Add a thread</Button>
{/if}

<style>
  .note {
    display: flex;
    max-width: 40rem;
    flex-direction: column;
    align-items: flex-start;
    border: 1px solid var(--cds-border-subtle);
    background-color: var(--cds-background);
  }

  .comment {
    display: flex;
    padding: 0.75rem 1rem 0;
    gap: 0.75rem;
  }

  .comment + :global(.bx--btn) {
    margin-top: 0.5rem;
  }

  p {
    font: inherit;
    letter-spacing: inherit;
  }

  strong {
    font-weight: 600;
  }

  .time {
    color: var(--cds-text-secondary);
  }

  .note :global(.bx--form-item) {
    align-self: stretch;
    padding: 0.75rem 1rem;
  }

  .buttons {
    align-self: flex-end;
    display: flex;
  }
</style>
