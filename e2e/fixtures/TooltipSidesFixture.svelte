<script lang="ts">
  import { Button, Tooltip } from "carbon-components-svelte";

  let open = false;
</script>

<Button on:click={() => (open = true)}>Open all</Button>

{#each ["", "Usage"] as triggerText}
  {#each [false, true] as hideIcon}
    {#if triggerText || !hideIcon}
      {#each ["start", "center", "end"] as const as align}
        <div
          style="display: flex; justify-content: center; gap: 3rem; padding: 2rem"
        >
          {#each ["left", "right"] as const as direction}
            <Tooltip
              {open}
              {align}
              {direction}
              {hideIcon}
              {triggerText}
              data-testid="{direction}-{align}{triggerText}{hideIcon
                ? '-text'
                : ''}"
            >
              <p>Counts the last 30 days.</p>
            </Tooltip>
          {/each}
        </div>
      {/each}
    {/if}
  {/each}
{/each}

{#each ["left", "right"] as const as direction}
  <div style="display: flex; justify-content: center; padding: 4rem">
    <Tooltip
      portalTooltip
      {direction}
      tooltipClass="portalled"
      iconDescription="Portalled {direction}"
    >
      <p>Counts the last 30 days.</p>
    </Tooltip>
  </div>
{/each}
