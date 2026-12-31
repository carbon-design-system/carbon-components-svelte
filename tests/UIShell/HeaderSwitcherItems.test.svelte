<script lang="ts">
  import HeaderSwitcher from "carbon-components-svelte/UIShell/HeaderSwitcher.svelte";
  import ProfileMenuItem from "carbon-components-svelte/UIShell/ProfileMenuItem.svelte";
  import type { ComponentProps } from "svelte";

  export let switcher: ComponentProps<HeaderSwitcher> = {};
  export let selectedId: string | undefined = undefined;
  export let recentIds: ReadonlyArray<string> = [];
  export let footer = false;
  export let onSelect: (event: CustomEvent) => void = () => {};
  export let onClose: (event: CustomEvent) => void = () => {};
  export let onRetry: () => void = () => {};
</script>

{#if footer}
  <HeaderSwitcher
    {...switcher}
    bind:selectedId
    bind:recentIds
    on:select={onSelect}
    on:close={onClose}
    on:retry={onRetry}
  >
    <ProfileMenuItem>Create account</ProfileMenuItem>
    <ProfileMenuItem>Manage accounts</ProfileMenuItem>
  </HeaderSwitcher>
{:else}
  <HeaderSwitcher
    {...switcher}
    bind:selectedId
    bind:recentIds
    on:select={onSelect}
    on:close={onClose}
    on:retry={onRetry}
  />
{/if}
<output data-testid="selected">{selectedId}</output>
<output data-testid="recent">{recentIds.join(",")}</output>
