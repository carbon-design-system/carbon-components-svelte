<script lang="ts">
  import BadgeIndicator from "carbon-components-svelte/BadgeIndicator/BadgeIndicator.svelte";
  import Header from "carbon-components-svelte/UIShell/Header.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SideNavMenu from "carbon-components-svelte/UIShell/SideNavMenu.svelte";
  import SideNavMenuItem from "carbon-components-svelte/UIShell/SideNavMenuItem.svelte";

  export let isOpen = false;
  export let railTrigger: "hover" | "press" = "press";
</script>

<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div on:click={(event) => event.preventDefault()}>
  <Header companyName="IBM" bind:isSideNavOpen={isOpen} />
  <SideNav rail {railTrigger} bind:isOpen ariaLabel="Pages">
    <SideNavItems>
      <SideNavLink text="Overview" href="/overview" />
      <SideNavMenu text="Compute">
        <SideNavMenuItem text="Instances" href="/instances" />
      </SideNavMenu>
      <SideNavMenu text="Data" badgeDescription="2 need attention">
        <BadgeIndicator slot="badge" count={2} />
        <SideNavMenuItem text="Databases" href="/databases" />
      </SideNavMenu>
    </SideNavItems>
  </SideNav>
  <button type="button">On the page</button>
</div>
<output>{isOpen}</output>
