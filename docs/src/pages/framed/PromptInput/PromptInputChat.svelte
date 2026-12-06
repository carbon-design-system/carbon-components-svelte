<script>
  import {
    Box,
    ChatLog,
    ChatMessage,
    PromptInput,
    UserAvatar,
  } from "carbon-components-svelte";
  import Bot from "carbon-icons-svelte/lib/Bot.svelte";
  import { onMount } from "svelte";

  let messages = [
    {
      id: 1,
      from: "them",
      text: "Hi! Ask me about your deployments, incidents or costs.",
    },
  ];
  let status = "ready";
  let timers = [];

  const answer =
    "billing-api failed its health check at 02:14 UTC and recovered after a restart at 02:31. No other service was affected.";

  // For demo purposes only: stands in for a request and a streamed reply.
  function ask(event) {
    const { text, attachments } = event.detail;
    const files = attachments.map((file) => file.name).join(", ");
    messages = [
      ...messages,
      { id: Date.now(), from: "me", text: files ? `${text} (${files})` : text },
    ];
    status = "submitted";
    const id = Date.now() + 1;
    timers.push(
      setTimeout(() => {
        status = "streaming";
        messages = [
          ...messages,
          { id, from: "them", text: "", streaming: true },
        ];
        answer.split(" ").forEach((word, index, words) => {
          timers.push(
            setTimeout(
              () => {
                const last = index === words.length - 1;
                messages = messages.map((message) =>
                  message.id === id
                    ? {
                        ...message,
                        text: `${message.text}${word} `,
                        streaming: !last,
                      }
                    : message,
                );
                if (last) status = "ready";
              },
              120 * (index + 1),
            ),
          );
        });
      }, 800),
    );
  }

  function stop() {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    messages = messages.map((message) => ({ ...message, streaming: false }));
    status = "ready";
  }

  onMount(() => stop);
</script>

<Box display="flex" direction="column" height="28rem">
  <ChatLog labelText="Conversation with the assistant">
    {#each messages as message (message.id)}
      <ChatMessage
        from={message.from}
        author={message.from === "me" ? "You" : "Assistant"}
        streaming={message.streaming}
      >
        <UserAvatar
          slot="avatar"
          size="sm"
          icon={Bot}
          backgroundColor="purple"
        />
        {message.text}
      </ChatMessage>
    {/each}
  </ChatLog>
  <PromptInput
    placeholder="Ask about your deployments"
    {status}
    on:submit={ask}
    on:stop={stop}
  />
</Box>
