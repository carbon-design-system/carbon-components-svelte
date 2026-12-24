<script lang="ts">
  import {
    BadgeIndicator,
    Content,
    Header,
    HeaderGlobalAction,
    HeaderSearch,
    HeaderUtilities,
    ProfileMenu,
    ProfileMenuHeader,
    SideNav,
    SideNavItems,
    SideNavLink,
  } from "carbon-components-svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  let unread = new URLSearchParams(location.search).has("badge") ? 4 : 0;
  let isSideNavOpen = false;

  const results = [
    { href: "#databases", text: "Databases", description: "Cloud resources" },
    { href: "#backups", text: "Database backups", description: "Storage" },
  ];
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <HeaderUtilities>
    <HeaderSearch {results} />
    <HeaderGlobalAction iconDescription="Settings" icon={Settings}>
      <svelte:fragment slot="badge">
        {#if unread}<BadgeIndicator />{/if}
      </svelte:fragment>
    </HeaderGlobalAction>
    <HeaderGlobalAction iconDescription="Help" icon={Help} />
    <HeaderGlobalAction
      iconDescription="Notifications"
      icon={Notification}
      on:click={() => (unread = 0)}
    >
      <svelte:fragment slot="badge">
        {#if unread}<BadgeIndicator count={unread} />{/if}
      </svelte:fragment>
    </HeaderGlobalAction>
    <ProfileMenu>
      <ProfileMenuHeader name="Elena Fischer" />
    </ProfileMenu>
  </HeaderUtilities>
</Header>
<SideNav bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <SideNavLink text="Overview" href="#overview" />
  </SideNavItems>
</SideNav>
<Content>Content</Content>
