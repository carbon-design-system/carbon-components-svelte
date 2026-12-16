<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import EmptyState from "carbon-components-svelte/EmptyState/EmptyState.svelte";
  import type { ComponentProps } from "svelte";

  export let kind: ComponentProps<EmptyState>["kind"] = "error";
  export let size: ComponentProps<EmptyState>["size"] = "lg";
  export let titleText = "";
  export let subtitleText = "";
  export let retryText: string | undefined = undefined;
  export let translateWithId: ComponentProps<EmptyState>["translateWithId"] =
    undefined;
  export let slots: "none" | "actions" | "text" = "none";

  let retries = 0;
</script>

{#if slots === "actions"}
  <EmptyState {kind} {size} data-testid="empty">
    <Button kind="tertiary">Contact support</Button>
  </EmptyState>
{:else if slots === "text"}
  <EmptyState {kind} {size} data-testid="empty">
    <svelte:fragment slot="titleChildren"
      >Billing is unavailable</svelte:fragment
    >
    <svelte:fragment slot="subtitleChildren">
      Read the <a href="#status">status page</a>.
    </svelte:fragment>
  </EmptyState>
{:else}
  <EmptyState
    {kind}
    {size}
    {titleText}
    {subtitleText}
    {translateWithId}
    {...retryText === undefined ? {} : { retryText }}
    data-testid="empty"
    on:retry={() => retries++}
  />
{/if}
<output data-testid="retries">{retries}</output>
