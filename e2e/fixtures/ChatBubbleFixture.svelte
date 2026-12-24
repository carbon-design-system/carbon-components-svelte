<script lang="ts">
  import { Button, ChatLog, ChatMessage } from "carbon-components-svelte";

  let width = 400;
  let streaming = true;
  let reply =
    "Three services share those nodes, and two of them restarted tonight.";

  const messages = [
    { id: "update", text: "Write an update for the team about last night." },
    {
      id: "clear",
      text: "Make it clear for people who don't know the service.",
    },
    { id: "id", text: "Yes: 0757_c7f4e1. It was stopped on 3 November." },
    { id: "short", text: "Is it up?" },
    {
      id: "german",
      text: "Welche Arbeitsspeicherbegrenzung haben die Knoten jetzt?",
    },
    {
      id: "arabic",
      text: "اكتب تحديثا للفريق عن ما حدث الليلة الماضية من فضلك.",
    },
    {
      id: "japanese",
      text: "昨夜の出来事についてチームへの報告を書いてください。",
    },
    {
      id: "name",
      text: "eu-de-1-prod-granite-inference-deployment-7f9c4b6d8-x2kvq-restart",
    },
    {
      id: "long",
      text: "The nightly batch raised the peak above the limit on two nodes, so both restarts were out-of-memory kills. I would like to move the batch to four in the morning, raise the limit of the pods to 12 GiB where the node has room for it, and restart them one at a time. Nobody should notice it, and we can go back at any moment if the memory still grows after that.",
    },
  ];
</script>

<div style="width: {width}px">
  <ChatLog labelText="Conversation">
    {#each messages as { id, text } (id)}
      <ChatMessage from="me" data-testid={id}>{text}</ChatMessage>
    {/each}
    <ChatMessage data-testid="reply" {streaming}>{reply}</ChatMessage>
    <ChatMessage data-testid="list">
      <p>There are two ways to do it, and both are safe:</p>
      <ul style="list-style: disc; padding-inline-start: 1rem">
        <li>Raise the limit</li>
        <li>Move the batch</li>
      </ul>
    </ChatMessage>
    <ChatMessage data-testid="block">
      <p>Read the memory of all nodes in the cluster again.</p>
      <div style="display: flex; justify-content: space-between">
        <span>Nodes</span><span>12</span>
      </div>
    </ChatMessage>
    <ChatMessage variant="plain" data-testid="plain">
      A plain answer has no bubble and keeps the full width of the log, so its
      lines are not balanced.
    </ChatMessage>
  </ChatLog>
</div>
<Button data-testid="narrow" on:click={() => (width = 300)}>Narrow</Button>
<Button data-testid="finish" on:click={() => (streaming = false)}>Finish</Button
>
<Button
  data-testid="edit"
  on:click={() => (reply = "Three services share those nodes, all are up now.")}
  >Edit</Button
>
