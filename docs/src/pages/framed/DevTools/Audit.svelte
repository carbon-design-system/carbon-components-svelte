<script>
  import { Button, CodeSnippet, Stack } from "carbon-components-svelte";
  import { audit } from "carbon-components-svelte/devtools";

  let card;
  let result = "";

  function handleClick() {
    const { findings } = audit({ scope: card });
    result = findings
      .map(({ message, fix }) => (fix ? `${message}\n  ${fix}` : message))
      .join("\n");
  }
</script>

<Stack gap={5}>
  <div bind:this={card} class="card">
    <p class="bx--type-heading-compact-01">Nightly backup</p>
    <p class="bx--type-body-compact-01 time">Finished at 11:40 PM</p>
  </div>
  <div>
    <Button size="sm" kind="tertiary" on:click={handleClick}>Audit</Button>
  </div>
  {#if result}
    <CodeSnippet type="multi" code={result} expanded />
  {/if}
</Stack>

<style>
  .card {
    display: grid;
    gap: 6px;
    padding: var(--cds-spacing-05);
    background: var(--cds-layer);
  }
  .time {
    color: #525252;
  }
</style>
