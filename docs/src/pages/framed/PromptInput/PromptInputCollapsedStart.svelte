<script>
  import {
    AgentAvatar,
    Loading,
    PromptInput,
    Tag,
  } from "carbon-components-svelte";

  let value = "";
  let status = "ready";
  let timer;

  function send() {
    status = "streaming";
    timer = setTimeout(() => (status = "ready"), 4000);
  }

  function stop() {
    clearTimeout(timer);
    status = "ready";
  }
</script>

<PromptInput
  collapsible
  labelText="Tell 3 agents"
  attachable={false}
  {status}
  bind:value
  on:submit={send}
  on:stop={stop}
>
  <svelte:fragment slot="collapsedStart">
    {#if status !== "ready"}
      <Loading small withOverlay={false} description="Working" />
    {:else}
      <AgentAvatar size="xs" creature={0} backgroundColor="magenta" />
      <AgentAvatar size="xs" creature={4} backgroundColor="teal" />
      <AgentAvatar size="xs" creature={9} backgroundColor="blue" />
    {/if}
    {#if value}
      <Tag size="sm">Draft</Tag>
    {/if}
  </svelte:fragment>
</PromptInput>
