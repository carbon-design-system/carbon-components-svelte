<script>
  import { Button, CodeSnippet, Stack } from "carbon-components-svelte";
  import { inspect } from "carbon-components-svelte/devtools";

  let card;
  let result = "";

  function handleClick() {
    const { color, background, contrast } = inspect(card);
    result = JSON.stringify({ color, background, contrast }, null, 2);
  }
</script>

<Stack gap={5}>
  <p bind:this={card} class="card">Backup finished at 11:40 PM</p>
  <div>
    <Button size="sm" kind="tertiary" on:click={handleClick}>Inspect</Button>
  </div>
  {#if result}
    <CodeSnippet type="multi" code={result} expanded />
  {/if}
</Stack>

<style>
  .card {
    padding: var(--cds-spacing-05);
    color: #525252;
    background: var(--cds-layer);
  }
</style>
