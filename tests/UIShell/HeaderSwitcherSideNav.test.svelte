<script lang="ts">
  import HeaderSwitcher from "carbon-components-svelte/UIShell/HeaderSwitcher.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import type { ComponentProps } from "svelte";

  export let switcher: ComponentProps<HeaderSwitcher> = {};
  export let selectedId: string | undefined = undefined;
  export let isOpen = true;
  export let rail = false;
  export let onSelect: (event: CustomEvent) => void = () => {};
  export let onClose: (event: CustomEvent) => void = () => {};
</script>

<SideNav ariaLabel="Pages" {rail} bind:isOpen>
  <HeaderSwitcher
    {...switcher}
    bind:selectedId
    on:select={onSelect}
    on:close={onClose}
  />
  <SideNavItems>
    <SideNavLink href="#overview" text="Overview" />
  </SideNavItems>
</SideNav>
<output data-testid="nav-open">{isOpen}</output>
