<script>
  import {
    Button,
    ChatLog,
    ChatMessage,
    ChatTask,
    PromptInput,
  } from "carbon-components-svelte";
  import Pause from "carbon-icons-svelte/lib/Pause.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import StopOutline from "carbon-icons-svelte/lib/StopOutline.svelte";
  import { onMount } from "svelte";

  const steps = [
    "Move the nightly batch to 04:00",
    "Raise the memory limit to 12 GiB",
    "Restart the pods, one node at a time",
    "Watch the memory for five minutes",
  ];

  let node = 6;
  let status = "active";
  let open = false;

  $: finished = status === "finished";
  $: value = 0.5 + node / 40;

  // For demo purposes only: simulates the work.
  onMount(() => {
    const interval = setInterval(() => {
      if (status !== "active") return;
      if (node === 10) status = "finished";
      else node += 1;
    }, 2000);
    return () => clearInterval(interval);
  });
</script>

<div class="chat">
  <ChatLog labelText="Conversation with the assistant" class="log">
    <ChatMessage from="me" author="You">
      Raise the limit on the ten nodes with room.
    </ChatMessage>
    <ChatMessage author="Assistant" showAuthor>
      I do it in four steps and tell you when it is finished. You can close this
      page.
    </ChatMessage>
  </ChatLog>
  <ChatTask
    {steps}
    currentIndex={2}
    {value}
    {status}
    detailText={finished
      ? "Ten of ten nodes"
      : `Step 3 of 4, node ${node} of 10`}
    stepText="Node {node} of 10"
    bind:open
  >
    <svelte:fragment slot="action">
      {#if !finished}
        <Button
          kind="ghost"
          size="small"
          icon={status === "paused" ? Play : Pause}
          on:click={() => (status = status === "paused" ? "active" : "paused")}
        >
          {status === "paused" ? "Resume" : "Pause"}
        </Button>
      {/if}
    </svelte:fragment>
    {#if !finished}
      <Button
        kind="danger-ghost"
        size="small"
        icon={StopOutline}
        on:click={() => (status = "paused")}
      >
        Stop after this node
      </Button>
    {/if}
  </ChatTask>
  <PromptInput labelText="Message" placeholder="Ask something else meanwhile" />
</div>

<style>
  .chat {
    display: flex;
    height: 30rem;
    flex-direction: column;
  }

  .chat :global(.log) {
    min-height: 0;
    flex: 1;
  }
</style>
