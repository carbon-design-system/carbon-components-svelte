<script lang="ts">
  import ChatLog from "carbon-components-svelte/Chat/ChatLog.svelte";
  import ChatMessage from "carbon-components-svelte/Chat/ChatMessage.svelte";

  export let jumpText: string | undefined = undefined;
  export let jump: () => void;
</script>

<ChatLog labelText="Conversation with Sam" {jumpText} on:jump={jump}>
  <ChatMessage author="Sam">Hi! How can I help?</ChatMessage>
</ChatLog>
