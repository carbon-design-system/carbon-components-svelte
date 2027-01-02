<script>
  import {
    Box,
    Button,
    ChatLog,
    ChatMessage,
    createChatSession,
    fakeChatStream,
    PromptInput,
    Stack,
    TextArea,
  } from "carbon-components-svelte";
  import ChevronLeft from "carbon-icons-svelte/lib/ChevronLeft.svelte";
  import ChevronRight from "carbon-icons-svelte/lib/ChevronRight.svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";
  import { onMount } from "svelte";

  // For demo purposes only: a fixed text stands in for your model.
  const answers = [
    "The export reads all 4 million invoices over one connection, so the other cores of the replica sit idle. Split the table into ranges of 50,000 ids and read four ranges at a time. That should bring it from 40 minutes to about 11.",
    "It is slow because it reads one row range at a time. Four connections in parallel should cut it from 40 minutes to about 11.",
  ];
  let requests = 0;

  const chat = createChatSession({
    onSend: ({ text, partial, signal }) => {
      const answer =
        answers.find((item) => partial && item.startsWith(partial)) ??
        answers[requests++ % answers.length];
      return fakeChatStream(answer.slice(partial.length), {
        signal,
        startDelayMs: 700,
        wordsPerChunk: 1,
        intervalMs: 80,
        failAfter: !partial && /\bfail\b/i.test(text) ? 12 : undefined,
      });
    },
  });

  onMount(() => chat.stop);

  let editing = "";
  let draft = "";
  let composer = null;

  // The pressed button goes away, so the focus goes to the composer.
  function run(action) {
    action();
    editing = "";
    composer?.focus();
  }

  const turn = ({ id, version, versions }, step) =>
    chat.showVersion(id, ((version - 1 + step + versions) % versions) + 1);
</script>

<Box display="flex" direction="column" height="32rem">
  <ChatLog labelText="Conversation with the assistant">
    {#each $chat.messages as message (`${message.parent}-${message.role}`)}
      <ChatMessage
        from={message.role === "user" ? "me" : "them"}
        author={message.role === "user" ? "You" : "Assistant"}
        streaming={message.state === "streaming" && message.content !== ""}
        typing={message.state === "streaming" && message.content === ""}
      >
        {#if editing === message.id}
          <Stack gap={3}>
            <TextArea
              autofocus
              hideLabel
              labelText="Edit your message"
              rows={2}
              bind:value={draft}
            />
            <Stack orientation="horizontal" gap={3}>
              <Button
                size="small"
                on:click={() =>
                  run(() => chat.edit(message.id, { text: draft }))}
                >Send</Button
              >
              <Button size="small" kind="ghost" on:click={() => run(() => {})}
                >Cancel</Button
              >
            </Stack>
          </Stack>
        {:else}
          {message.content}
        {/if}
        <svelte:fragment slot="actions">
          {#if message.role === "user" && editing !== message.id}
            <Button
              kind="ghost"
              size="small"
              icon={Edit}
              iconDescription="Edit message"
              on:click={() => {
                editing = message.id;
                draft = message.content;
              }}
            />
          {/if}
        </svelte:fragment>
        <Stack slot="meta" orientation="horizontal" align="center" gap={3}>
          {#if message.versions > 1}
            <Button
              kind="ghost"
              size="small"
              icon={ChevronLeft}
              iconProps={{ class: "bx--icon--mirror-rtl" }}
              iconDescription="Previous version"
              on:click={() => turn(message, -1)}
            />
            {message.version} of {message.versions}
            <Button
              kind="ghost"
              size="small"
              icon={ChevronRight}
              iconProps={{ class: "bx--icon--mirror-rtl" }}
              iconDescription="Next version"
              on:click={() => turn(message, 1)}
            />
          {/if}
          {#if message.state === "stopped"}
            You stopped this answer.
          {:else if message.state === "failed"}
            The connection was lost.
          {/if}
          {#if message.state === "stopped" || message.state === "failed"}
            <Button kind="ghost" size="small" on:click={() => run(chat.resume)}
              >Continue</Button
            >
          {/if}
          {#if message.role === "assistant" && message.state !== "streaming"}
            <Button
              kind="ghost"
              size="small"
              on:click={() => run(() => chat.regenerate(message.id))}
              >Try again</Button
            >
          {/if}
        </Stack>
      </ChatMessage>
    {/each}
  </ChatLog>
  <PromptInput
    bind:ref={composer}
    placeholder="Ask why the invoice export is slow"
    status={$chat.status}
    on:submit={(event) => chat.send(event.detail)}
    on:stop={chat.stop}
  />
</Box>
