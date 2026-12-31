<script lang="ts">
  import {
    Button,
    ChatLog,
    ChatMessage,
    OverflowMenu,
    OverflowMenuItem,
  } from "carbon-components-svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";

  const params = new URLSearchParams(location.search);
  let older: string[] = [];
  let messages = Array.from(
    { length: 30 },
    (_, index) => `Message ${index + 1}`,
  );
</script>

<div style="display: flex; height: 240px; flex-direction: column; width: 320px">
  <ChatLog labelText="Conversation" data-testid="log">
    {#each older as text, index (text)}
      <ChatMessage from={index % 2 ? "me" : "them"}>{text}</ChatMessage>
    {/each}
    {#each messages as text, index (text)}
      <ChatMessage
        from={index % 2 ? "me" : "them"}
        author={index % 2 ? "You" : "Sam"}
      >
        {text}
        {#if params.has("menu") && index === 29}
          <OverflowMenu>
            <OverflowMenuItem text="Copy" />
            <OverflowMenuItem text="Report" />
          </OverflowMenu>
        {/if}
      </ChatMessage>
    {/each}
  </ChatLog>
</div>
<ul style="list-style: none; padding: 0; width: 320px">
  <ChatMessage data-testid="no-meta">
    Grouped
    <svelte:fragment slot="meta">
      {#if false}
        9:41 AM
      {/if}
    </svelte:fragment>
  </ChatMessage>
</ul>
<Button
  data-testid="add"
  on:click={() => (messages = [...messages, `Message ${messages.length + 1}`])}
>
  Add
</Button>
<Button
  data-testid="send"
  on:click={() => {
    // Even messages come from "me"; skip ahead so the new one is mine.
    if (messages.length % 2 === 0)
      messages = [...messages, `Message ${messages.length + 1}`];
    messages = [...messages, `Message ${messages.length + 1}`];
  }}
>
  Send
</Button>
<Button
  data-testid="older"
  on:click={() => {
    older = Array.from({ length: 20 }, (_, index) => `Older ${index + 1}`);
  }}
>
  Load older
</Button>
<ul style="list-style: none; padding: 0; max-width: 358px">
  {#each ["them", "me"] as const as from}
    {#each [0, 1, 4] as count}
      <ChatMessage {from} data-testid="{from}-{count}">
        Both restarts were out-of-memory kills. The nightly batch raised the
        peak above the limit on two nodes.
        <svelte:fragment slot="actions">
          {#each { length: count } as _, index}
            <Button
              kind="ghost"
              size="small"
              icon={Copy}
              iconDescription="Action {index + 1}"
            />
          {/each}
        </svelte:fragment>
      </ChatMessage>
    {/each}
    <ChatMessage {from} data-testid="{from}-short">
      Yes
      <Button
        slot="actions"
        kind="ghost"
        size="small"
        icon={Copy}
        iconDescription="Copy"
      />
    </ChatMessage>
  {/each}
</ul>
