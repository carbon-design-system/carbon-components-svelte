<script lang="ts">
  import EmptyState from "carbon-components-svelte/EmptyState/EmptyState.svelte";

  /** What the page does before the empty state goes. */
  export let load: () => Promise<void> | void = () => {};
  /** What the page does after it. */
  export let loaded: () => void = () => {};

  let isEmpty = true;

  async function leave() {
    await load();
    isEmpty = false;
    loaded();
  }
</script>

<input aria-label="Search" />
<section aria-label="Reports" data-testid="region">
  {#if isEmpty}
    <div>
      <EmptyState
        kind="error"
        suggestions={[{ id: 1, value: "Last month" }]}
        on:retry={leave}
        on:select={leave}
      />
    </div>
  {:else}
    <a href="#report">Invoices by month</a>
  {/if}
</section>
