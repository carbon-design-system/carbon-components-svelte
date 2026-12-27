<script lang="ts">
  import { Text } from "carbon-components-svelte";

  export let title: string;
  /** A count beside the title. */
  export let count: number | undefined = undefined;

  let ref: HTMLElement;

  export function focus() {
    ref.focus();
  }
</script>

<section bind:this={ref} aria-label={title} tabindex="-1">
  <header>
    <Text tag="h2" type="heading-compact-01" color="primary">{title}</Text>
    {#if count}
      <Text tag="span" type="body-compact-01" color="secondary">{count}</Text>
    {/if}
    <div class="action"><slot name="action" /></div>
  </header>
  <slot />
</section>

<style>
  section:focus-visible {
    outline: 2px solid var(--cds-focus);
    outline-offset: -2px;
  }

  header {
    display: flex;
    align-items: center;
    background-color: var(--cds-layer);
    block-size: 2.5rem;
    border-block: 1px solid var(--cds-border-subtle);
    gap: var(--cds-spacing-03);
    margin-block-start: -1px;
    padding-inline-start: var(--cds-spacing-05);
  }

  .action {
    margin-inline-start: auto;
  }
</style>
