<script>
  import { ChatLog, ChatMessage, ChatVersions } from "carbon-components-svelte";

  // Each version of the question has the messages that came after it.
  const branches = [
    {
      question: "How often did it restart last night?",
      replies: [
        { from: "them", text: "Twice, at 02:14 and 02:31." },
        { from: "me", text: "On which nodes?" },
        { from: "them", text: "On worker-fra-03 and worker-fra-07." },
      ],
    },
    {
      question: "How often did it restart in November?",
      replies: [
        { from: "them", text: "Four times, always during the nightly batch." },
      ],
    },
  ];
  let page = 2;

  $: branch = branches[page - 1];
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You">
    {branch.question}
    <ChatVersions
      slot="footer"
      labelText="Versions of the question"
      bind:page
      count={branches.length}
    />
  </ChatMessage>
  {#each branch.replies as reply (reply.text)}
    <ChatMessage
      from={reply.from}
      author={reply.from === "me" ? "You" : "Assistant"}
    >
      {reply.text}
    </ChatMessage>
  {/each}
</ChatLog>
