<script lang="ts">
  import ChatLog from "carbon-components-svelte/Chat/ChatLog.svelte";
  import ChatMessage from "carbon-components-svelte/Chat/ChatMessage.svelte";

  export let showAuthor = true;
  export let typing = false;
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage
    variant="plain"
    author="Assistant"
    {showAuthor}
    {typing}
    status="sent"
    data-testid="answer"
  >
    <span slot="avatar">AV</span>
    <button slot="decorator" type="button">AI</button>
    <span slot="meta">Granite 4</span>
    Two nodes ran out of memory.
    <button slot="footer" type="button">Copy</button>
  </ChatMessage>
</ChatLog>
