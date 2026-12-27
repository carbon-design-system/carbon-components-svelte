<script lang="ts">
  import { ActionSet, Button, Popconfirm } from "carbon-components-svelte";
</script>

<!-- Sets of two, three and four actions, in narrow boxes and a wide one. -->
{#each [240, 320, 1000] as width}
  {#each [2, 3, 4] as count}
    <div
      data-testid="set-{count}-{width}"
      style="width: {width}px; margin: 1rem;"
    >
      <ActionSet size={count > 3 ? "xl" : "lg"}>
        {#if count > 3}
          <Button kind="ghost">Learn more</Button>
        {/if}
        {#if count > 2}
          <Button kind="secondary">Cancel</Button>
        {/if}
        <Button kind="danger">Delete</Button>
        <Button>Save</Button>
      </ActionSet>
    </div>
  {/each}
{/each}

<!-- Two actions that each get a quarter of the row, in sizes with a button in
     a wrapper too. -->
{#each [390, 800] as width}
  <div data-testid="set-xl-{width}" style="width: {width}px; margin: 1rem;">
    <ActionSet size="xl">
      <Button kind="secondary">Reject order</Button>
      <Button>Approve 240 lines</Button>
    </ActionSet>
  </div>
  {#each ["lg", "xl"] as const as size}
    <div
      data-testid="set-wrapped-{size}-{width}"
      style="width: {width}px; margin: 1rem;"
    >
      <ActionSet {size}>
        <Popconfirm title="Send back" let:toggle>
          <Button kind="secondary" on:click={toggle}>Send back</Button>
        </Popconfirm>
        <Button>Approve</Button>
      </ActionSet>
    </div>
  {/each}
{/each}

<!-- Three `lg` actions, where a quarter of the row can't hold a word, and a
     ghost action as tall as its neighbors. -->
{#each [520, 800] as width}
  {#each ["lg", "xl"] as const as size}
    <div
      data-testid="set-ghost-{size}-{width}"
      style="width: {width}px; margin: 1rem;"
    >
      <ActionSet {size}>
        <Button kind="ghost">Pause</Button>
        <Button kind="secondary">Report a problem</Button>
        <Button>Test the brakes</Button>
      </ActionSet>
    </div>
  {/each}
{/each}

<div data-testid="set-fixed-320" style="width: 320px; margin: 1rem;">
  <ActionSet size="xl" disableStacking>
    <Button kind="secondary">Cancel</Button>
    <Button>Save</Button>
  </ActionSet>
</div>
