<script>
  import {
    BottomNav,
    BottomNavLink,
    Content,
    Header,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";
  import Security from "carbon-icons-svelte/lib/Security.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  let isSideNavOpen = false;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<SideNav ariaLabel="All pages" bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <SideNavLink href="/overview" icon={Dashboard} text="Overview" />
    <SideNavLink href="/instances" icon={Chip} text="Instances" isSelected />
    <SideNavLink href="/databases" icon={DataBase} text="Databases" />
    <SideNavLink href="/access" icon={Security} text="Access" />
    <SideNavLink href="/invoices" icon={Receipt} text="Invoices" />
    <SideNavLink href="/settings" icon={Settings} text="Settings" />
  </SideNavItems>
</SideNav>

<Content>
  <h1>Instances</h1>
</Content>

<BottomNav bind:isSideNavOpen>
  <BottomNavLink href="/overview" icon={Dashboard} text="Overview" />
  <BottomNavLink href="/instances" icon={Chip} text="Instances" isSelected />
  <BottomNavLink href="/databases" icon={DataBase} text="Databases" />
  <BottomNavLink
    href="/access"
    icon={Security}
    text="Access"
    badge={2}
    badgeDescription="2 open requests"
  />
</BottomNav>
