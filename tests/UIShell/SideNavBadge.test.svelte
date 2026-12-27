<script lang="ts">
  import BadgeIndicator from "carbon-components-svelte/BadgeIndicator/BadgeIndicator.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SideNavMenu from "carbon-components-svelte/UIShell/SideNavMenu.svelte";
  import SideNavMenuItem from "carbon-components-svelte/UIShell/SideNavMenuItem.svelte";
</script>

{#each [SideNavLink, SideNavMenu, SideNavMenuItem] as Item, i}
  <svelte:component this={Item} text="Archive" data-testid="plain-{i}" />
  <svelte:component this={Item} text="Archive" data-testid="badge-{i}">
    <BadgeIndicator slot="badge" count={2} />
  </svelte:component>
{/each}
