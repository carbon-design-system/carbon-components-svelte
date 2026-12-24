<script lang="ts">
  import Content from "carbon-components-svelte/UIShell/Content.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SideNavMenu from "carbon-components-svelte/UIShell/SideNavMenu.svelte";
  import SideNavMenuItem from "carbon-components-svelte/UIShell/SideNavMenuItem.svelte";

  export let isOpen = true;
  export let keepOpen = false;
  export let focusHeading = false;
  export let onClose: () => void = () => {};

  let heading: HTMLHeadingElement;
</script>

<SideNav
  bind:isOpen
  on:close={(event) => {
    onClose();
    if (keepOpen) event.preventDefault();
  }}
>
  <SideNavItems>
    <SideNavLink
      text="Images"
      href="#/images"
      on:click={() => {
        if (focusHeading) heading.focus();
      }}
    />
    <SideNavLink text="Section" href="#section" />
    <SideNavLink text="Docs" href="#/docs" target="_blank" />
    <SideNavLink
      text="Loading"
      href="#/loading"
      on:click={(event) => event.preventDefault()}
    />
    <SideNavMenu text="Storage">
      <SideNavMenuItem text="Buckets" href="#/buckets" />
    </SideNavMenu>
  </SideNavItems>
</SideNav>
<Content>
  <h1 bind:this={heading} tabindex="-1">Page</h1>
  <h2 id="section">Section</h2>
</Content>
