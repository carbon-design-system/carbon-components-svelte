<script>
  import {
    Box,
    ChatLog,
    ChatMessage,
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
  const words = answer.split(" ");

  let messages = [
    {
      id: 1,
      from: "them",
      text: "Hi! Ask me about your deployments, incidents or costs.",
    },
  ];
  let status = "ready";
  let timer;

  function update(id, change) {
    messages = messages.map((message) =>
      message.id === id ? { ...message, ...change } : message,
    );
  }

  // For demo purposes only: stands in for a request and a streamed reply.
  function stream(id, count) {
    status = "streaming";
    const done = count === words.length;
    update(id, {
      count,
      text: words.slice(0, count).join(" "),
      streaming: !done,
      stopped: false,
    });
    if (done) status = "ready";
    else timer = setTimeout(() => stream(id, count + 1), 60);
  }

  function ask(event) {
    const { text, attachments } = event.detail;
    const files = attachments.map((file) => file.name).join(", ");
    messages = [
      ...messages,
      { id: Date.now(), from: "me", text: files ? `${text} (${files})` : text },
    ];
    status = "submitted";
    const id = Date.now() + 1;
    timer = setTimeout(() => {
      messages = [...messages, { id, from: "them", text: "" }];
      stream(id, 1);
    }, 800);
  }

  function stop() {
    clearTimeout(timer);
    const last = messages[messages.length - 1];
    if (last.streaming) update(last.id, { streaming: false, stopped: true });
    status = "ready";
  }

  onMount(() => () => clearTimeout(timer));
</script>

<Box display="flex" direction="column" height="28rem">
  <ChatLog labelText="Conversation with the assistant" follow="question">
    {#each messages as message (message.id)}
      {#if message.from === "me"}
        <ChatMessage from="me" author="You">{message.text}</ChatMessage>
      {:else}
        <ChatMessage
          variant="plain"
          author="Assistant"
          showAuthor
          streaming={message.streaming}
          status={message.stopped ? "stopped" : undefined}
          statusText={() => "You stopped this answer."}
          retryText="Continue"
          on:retry={() => stream(message.id, message.count)}
        >
          <Prose variant="compact">
            {#each message.text.split("\n") as paragraph}
              <p>{paragraph}</p>
            {/each}
          </Prose>
        </ChatMessage>
      {/if}
    {/each}
  </ChatLog>
  <PromptInput
    placeholder="Ask about your deployments"
    {status}
    on:submit={ask}
    on:stop={stop}
  />
</Box>
