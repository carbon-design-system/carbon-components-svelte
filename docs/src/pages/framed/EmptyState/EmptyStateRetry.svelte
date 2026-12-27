<script>
  import {
    announce,
    EmptyState,
    InlineLoading,
    ListItem,
    UnorderedList,
  } from "carbon-components-svelte";
  import Warning from "carbon-pictograms-svelte/lib/Warning_02.svelte";

  /** @type {"loading" | "error" | "loaded"} */
  let status = "error";
  let attempts = 0;
  /** @type {HTMLElement} */
  let region;

  async function load() {
    status = "loading";
    attempts += 1;
    // Retry removes its button. Keep focus in the region, not on <body>.
    region.focus();
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // The first retry fails too; the second loads.
    if (attempts < 2) {
      status = "error";
      announce("Reports couldn't load.");
    } else {
      status = "loaded";
      announce("3 reports loaded.");
    }
  }
</script>

<section
  bind:this={region}
  tabindex="-1"
  aria-label="Reports"
  aria-busy={status === "loading"}
>
  {#if status === "error"}
    <EmptyState kind="error" on:retry={load}>
      <Warning slot="illustration" />
    </EmptyState>
  {:else if status === "loading"}
    <InlineLoading description="Loading reports" />
  {:else}
    <UnorderedList>
      <ListItem>Invoices by month</ListItem>
      <ListItem>Spend by service</ListItem>
      <ListItem>Usage forecast</ListItem>
    </UnorderedList>
  {/if}
</section>
