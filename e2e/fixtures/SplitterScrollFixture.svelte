<script lang="ts">
  import {
    OverflowMenu,
    OverflowMenuItem,
    Splitter,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const variant = params.get("variant") ?? "horizontal";
  const size = Number(params.get("size") ?? 50);
  const lines = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}`);
</script>

<!-- Panes with more than they show, and a hidden label at their end. -->
<div class="frame">
  {#if variant === "nested"}
    <Splitter {size} separatorLabel="Resize">
      <p slot="start">Files</p>
      <Splitter
        slot="end"
        orientation="vertical"
        separatorLabel="Resize terminal"
      >
        <div slot="start">
          {#each lines as line (line)}
            <p>{line}</p>
          {/each}
          <TextInput hideLabel labelText="Command" />
        </div>
        <p slot="end">Terminal</p>
      </Splitter>
    </Splitter>
  {:else}
    <Splitter
      {size}
      min={0}
      separatorLabel="Resize"
      orientation={variant === "vertical" ? "vertical" : "horizontal"}
    >
      <div slot="start">
        {#each lines as line, i (line)}
          <p>{line}</p>
          {#if i === 9}
            <OverflowMenu iconDescription="Line actions">
              <OverflowMenuItem text="Copy" />
              <OverflowMenuItem text="Delete" />
            </OverflowMenu>
          {/if}
        {/each}
        <TextInput hideLabel labelText="Name" />
      </div>
      <!-- Fills the pane, with a position of its own. -->
      <div slot="end" class="positioned">
        {#each lines as line (line)}
          <p>{line}</p>
        {/each}
        <TextInput hideLabel labelText="Value" />
      </div>
    </Splitter>
  {/if}
</div>

<style>
  .frame {
    inline-size: 100%;
    max-inline-size: 30rem;
    block-size: 15rem;
  }

  .positioned {
    position: relative;
    background: var(--cds-layer);
  }
</style>
