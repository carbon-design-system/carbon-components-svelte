<script>
  import {
    ChatLog,
    ChatMessage,
    Mentions,
    PromptInput,
  } from "carbon-components-svelte";

  const commands = [
    {
      id: "compare",
      text: "compare",
      secondary: "Two periods, nodes or versions side by side",
    },
    {
      id: "explain",
      text: "explain",
      secondary: "What an error means, and what to do",
    },
    {
      id: "draft",
      text: "draft",
      secondary: "An update for your team from this conversation",
    },
  ];
  const nodes = [
    { id: "n3", text: "worker-fra-03", secondary: "16 GiB, 1 restart" },
    { id: "n7", text: "worker-fra-07", secondary: "16 GiB, 1 restart" },
    { id: "n11", text: "worker-fra-11", secondary: "32 GiB, no restarts" },
  ];

  let ref = null;
  let mentions = [];
  let messages = [];

  function send({ detail }) {
    // A real page sends the ids along with the text.
    const ids = mentions.map(({ id }) => id);
    messages = [...messages, { id: messages.length, text: detail.text, ids }];
  }
</script>

<div class="chat">
  <ChatLog labelText="Conversation with the assistant" class="log">
    <ChatMessage author="Assistant">
      Both restarts were out-of-memory kills. Type / for commands and @ to add a
      node.
    </ChatMessage>
    {#each messages as message (message.id)}
      <ChatMessage from="me" author="You">{message.text}</ChatMessage>
    {/each}
  </ChatLog>
  <PromptInput
    bind:ref
    labelText="Message"
    placeholder="Ask, or type / for commands and @ to add a node"
    on:submit={send}
  />
  <Mentions
    field={ref}
    placement="field"
    triggers={[
      {
        char: "/",
        items: commands,
        position: "line-start",
        label: "Commands",
      },
      { char: "@", items: nodes, label: "Nodes" },
    ]}
    bind:mentions
  />
</div>

<style>
  .chat {
    display: flex;
    height: 24rem;
    flex-direction: column;
  }

  .chat :global(.log) {
    min-height: 0;
    flex: 1;
  }
</style>
