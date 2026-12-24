<script>
  import {
    Box,
    ChatLog,
    ChatMessage,
    createChatSession,
    fakeChatStream,
    PromptInput,
    Prose,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const answer = [
    "billing-api failed its health check at 02:14 UTC and recovered after a restart at 02:31. No other service was affected.",
    "The nightly batch raised its memory above the limit of 8 GiB on two nodes, worker-fra-03 and worker-fra-07. The platform stopped the service on both, and the requests moved to the other ten nodes. The slowest of them took 2.1 seconds, twice as long as on a normal night.",
    "It can happen again tonight. The batch starts at 02:00 and needs about 9 GiB at its peak. You can raise the limit to 12 GiB, or move the batch to 04:00, when fewer requests run.",
    "Raising the limit takes a few minutes and restarts one node at a time. Both nodes have enough free memory for it. The change needs an approval from the platform team.",
  ].join("\n");

  const chat = createChatSession({
    messages: [
      {
        role: "assistant",
        content: "Hi! Ask me about your deployments, incidents or costs.",
      },
    ],
    // For demo purposes only: stands in for a request and a streamed reply.
    onSend: ({ partial, signal }) =>
      fakeChatStream(answer.slice(partial.length), {
        signal,
        startDelayMs: 800,
        wordsPerChunk: 1,
        intervalMs: 60,
      }),
  });

  onMount(() => chat.stop);
</script>

<Box display="flex" direction="column" height="28rem">
  <ChatLog labelText="Conversation with the assistant" follow="question">
    {#each $chat.messages as message (message.id)}
      {#if message.role === "user"}
        <ChatMessage from="me" author="You">
          {message.content}
          {#if message.attachments.length > 0}
            ({message.attachments.map((file) => file.name).join(", ")})
          {/if}
        </ChatMessage>
      {:else}
        <ChatMessage
          variant="plain"
          author="Assistant"
          showAuthor
          streaming={message.state === "streaming" && message.content !== ""}
          typing={message.state === "streaming" && message.content === ""}
          status={message.state === "stopped" ? "stopped" : undefined}
          statusText={() => "You stopped this answer."}
          retryText="Continue"
          on:retry={chat.resume}
        >
          <Prose variant="compact">
            {#each message.content.split("\n") as paragraph}
              <p>{paragraph}</p>
            {/each}
          </Prose>
        </ChatMessage>
      {/if}
    {/each}
  </ChatLog>
  <PromptInput
    placeholder="Ask about your deployments"
    status={$chat.status}
    on:submit={(event) => chat.send(event.detail)}
    on:stop={chat.stop}
  />
</Box>
