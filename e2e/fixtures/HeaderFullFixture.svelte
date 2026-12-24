<script lang="ts">
  import {
    Content,
    Header,
    HeaderAction,
    HeaderActionLink,
    HeaderGlobalAction,
    HeaderNav,
    HeaderNavItem,
    HeaderNavMenu,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderSearch,
    HeaderSideNavItems,
    HeaderSwitcher,
    HeaderUtilities,
    ProfileMenu,
    ProfileMenuHeader,
    ProfileMenuItem,
    ProfileMenuList,
    SideNav,
    SideNavItems,
    SideNavLink,
  } from "carbon-components-svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  const params = new URLSearchParams(location.search);
  const nav = params.has("nav");
  const shortcut = params.has("shortcut") ? "mod+k" : undefined;

  let isSideNavOpen = false;
  let last = "";
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  {#if nav}
    <HeaderSwitcher text="Production workspace">
      <ProfileMenuList>
        <ProfileMenuItem href="#staging">Staging workspace</ProfileMenuItem>
      </ProfileMenuList>
    </HeaderSwitcher>
    <HeaderNav aria-label="IBM Cloud">
      <HeaderNavItem href="#catalog" text="Catalog" />
      <HeaderNavItem href="#docs" text="Docs" />
      <HeaderNavItem href="#support" text="Support" />
      <HeaderNavItem href="#status" text="Status" />
      <HeaderNavItem href="#billing" text="Billing" />
      <HeaderNavMenu text="Manage">
        <HeaderNavItem href="#account" text="Account" />
      </HeaderNavMenu>
    </HeaderNav>
  {/if}
  <HeaderUtilities>
    <HeaderSearch {shortcut} />
    <HeaderActionLink
      aria-label="Release notes"
      href="#release-notes"
      icon={Launch}
    />
    <HeaderGlobalAction
      iconDescription="Edit"
      icon={Edit}
      on:click={() => (last = "Edit")}
    />
    <HeaderGlobalAction
      iconDescription="Settings"
      shortcut="s"
      icon={Settings}
      on:click={() => (last = "Settings")}
    />
    <HeaderAction iconDescription="Help" icon={Help}>
      <HeaderPanelLinks>
        <HeaderPanelLink href="#guides">Guides</HeaderPanelLink>
      </HeaderPanelLinks>
    </HeaderAction>
    <HeaderAction iconDescription="Notifications" icon={Notification}>
      <HeaderPanelLinks>
        <HeaderPanelLink href="#invoice">Invoice is ready</HeaderPanelLink>
      </HeaderPanelLinks>
    </HeaderAction>
    <ProfileMenu>
      <ProfileMenuHeader name="Elena Fischer" />
    </ProfileMenu>
    <HeaderAction iconDescription="App switcher">
      <HeaderPanelLinks>
        <HeaderPanelLink href="#console">Cloud console</HeaderPanelLink>
      </HeaderPanelLinks>
    </HeaderAction>
  </HeaderUtilities>
</Header>
<SideNav bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    {#if nav}
      <HeaderSideNavItems aria-label="IBM Cloud">
        <HeaderNavItem href="#catalog" text="Catalog" />
        <HeaderNavItem href="#docs" text="Docs" />
      </HeaderSideNavItems>
    {/if}
    <SideNavLink text="Overview" href="#overview" />
  </SideNavItems>
</SideNav>
<Content>
  <p>Last action: <output>{last}</output></p>
</Content>
