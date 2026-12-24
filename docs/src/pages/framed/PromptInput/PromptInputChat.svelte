<script>
  import {
    Box,
    ChatLog,
    ChatMessage,
    createChatSession,
    fakeChatStream,
    PromptInput,
    UserAvatar,
  } from "carbon-components-svelte";
  import Bot from "carbon-icons-svelte/lib/Bot.svelte";
  import { onMount } from "svelte";

  const answer =
    "billing-api failed its health check at 02:14 UTC and recovered after a restart at 02:31. No other service was affected.";

  const chat = createChatSession({
    messages: [
      {
        role: "assistant",
        content: "Hi! Ask me about your deployments, incidents or costs.",
      },
    ],
    // For demo purposes only: stands in for a request and a streamed reply.
    onSend: ({ signal }) =>
      fakeChatStream(answer, {
        signal,
        startDelayMs: 800,
        wordsPerChunk: 1,
        intervalMs: 120,
      }),
  });

  onMount(() => chat.stop);
</script>

<Box display="flex" direction="column" height="28rem">
  <ChatLog labelText="Conversation with the assistant">
    {#each $chat.messages as message (message.id)}
      <ChatMessage
        from={message.role === "user" ? "me" : "them"}
        author={message.role === "user" ? "You" : "Assistant"}
        streaming={message.state === "streaming" && message.content !== ""}
        typing={message.state === "streaming" && message.content === ""}
      >
        <UserAvatar
          slot="avatar"
          size="sm"
          icon={Bot}
          backgroundColor="purple"
        />
        {message.content}
        {#if message.attachments.length > 0}
          ({message.attachments.map((file) => file.name).join(", ")})
        {/if}
      </ChatMessage>
    {/each}
  </ChatLog>
  <PromptInput
    placeholder="Ask about your deployments"
    status={$chat.status}
    on:submit={(event) => chat.send(event.detail)}
    on:stop={chat.stop}
  />
</Box>
