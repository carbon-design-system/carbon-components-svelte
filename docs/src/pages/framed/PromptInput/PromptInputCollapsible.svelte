<script>
  import { PromptInput, Stack } from "carbon-components-svelte";

  let sent = [];
</script>

<div class="canvas">
  <Stack gap={3}>
    {#each sent as text}
      <p>{text}</p>
    {:else}
      <p>Press / to tell the agents what to change.</p>
    {/each}
  </Stack>
  <div class="composer">
    <PromptInput
      collapsible
      shortcut="/"
      labelText="Tell 5 agents"
      placeholder="Bend the antennae like the lid"
      attachable={false}
      on:submit={(event) => (sent = [...sent, event.detail.text])}
    />
  </div>
</div>

<style>
  .canvas {
    position: relative;
    min-height: 16rem;
  }

  .composer {
    position: absolute;
    inset-block-end: 1rem;
    inset-inline: 0;
    display: flex;
    flex-direction: column;
    max-width: 28rem;
    margin-inline: auto;
  }
</style>
