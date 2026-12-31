<script>
  import {
    Button,
    DiffViewer,
    TextArea,
    UserAvatar,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  const oldText = `import { wait } from "./wait.js";

/** Sends a payment again until it goes through. */
export async function retry(send, attempts) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (await send()) return true;
    await wait(200 * attempt);
  }
  return false;
}
`;
  const newText = oldText
    .replace("send, attempts)", "send, attempts = 5)")
    .replace("wait(200 * attempt)", "wait(200 * 2 ** attempt)");

  let reply = "";
  /** @type {{ id: string; side: "old" | "new"; number: number; comments: { name: string; text: string }[] }[]} */
  let details = [
    {
      id: "wait",
      side: "new",
      number: 7,
      comments: [
        {
          name: "Kofi Mensah",
          text: "The fifth wait is 6.4 s. SEPA Instant allows 10 s in all.",
        },
      ],
    },
  ];

  function send(thread) {
    if (!reply) return;
    const comment = { name: "Mei Tanaka", text: reply };
    details = details.map((item) =>
      item === thread
        ? { ...item, comments: [...item.comments, comment] }
        : item,
    );
    reply = "";
  }
</script>

<DiffViewer
  fileName="src/retry.js"
  {oldText}
  {newText}
  highlight={tokenize}
  language="js"
  sideBySide
  {details}
>
  <svelte:fragment slot="details" let:item>
    <div class="thread">
      {#each item.comments as comment}
        <div class="comment">
          <UserAvatar size="sm" name={comment.name} />
          <div>
            <strong>{comment.name}</strong>
            <div>{comment.text}</div>
          </div>
        </div>
      {/each}
      <TextArea labelText="Reply" rows={2} bind:value={reply} />
      <div class="actions">
        <Button
          kind="ghost"
          size="small"
          on:click={() => {
            details = details.filter(({ id }) => id !== item.id);
          }}
        >
          Resolve
        </Button>
        <Button size="small" on:click={() => send(item)}>Reply</Button>
      </div>
    </div>
  </svelte:fragment>
</DiffViewer>

<style>
  .thread {
    display: flex;
    flex-direction: column;
    max-width: 40rem;
    padding: 1rem;
    border: 1px solid var(--cds-border-subtle);
    background-color: var(--cds-background);
    gap: 1rem;
  }

  .comment {
    display: flex;
    gap: 0.75rem;
  }

  strong {
    font-weight: 600;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
