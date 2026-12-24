<script>
  import {
    BadgeIndicator,
    Column,
    Content,
    Grid,
    Header,
    Row,
    SideNav,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
    SkipToContent,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  let isOpen = false;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen={isOpen}>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<SideNav rail railTrigger="press" bind:isOpen>
  <SideNavItems>
    <SideNavLink icon={Dashboard} text="Overview" href="/overview" />
    <SideNavMenu icon={Chip} text="Compute">
      <SideNavMenuItem href="/instances" text="Instances" isSelected />
      <SideNavMenuItem href="/images" text="Images" />
      <SideNavMenuItem href="/snapshots" text="Snapshots" />
    </SideNavMenu>
    <SideNavMenu
      icon={DataBase}
      text="Data"
      badgeDescription="2 need attention"
    >
      <BadgeIndicator slot="badge" count={2} />
      <SideNavMenuItem href="/databases" text="Databases" />
      <SideNavMenuItem href="/backups" text="Backups" />
    </SideNavMenu>
    <SideNavLink icon={Settings} text="Settings" href="/settings" />
  </SideNavItems>
</SideNav>

<Content>
  <Grid>
    <Row>
      <Column><h1>Instances</h1></Column>
    </Row>
  </Grid>
</Content>
