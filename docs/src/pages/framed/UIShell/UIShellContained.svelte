<script>
  import {
    Content,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
    UIShellContainer,
  } from "carbon-components-svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import Rocket from "carbon-icons-svelte/lib/Rocket.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  let isSideNavOpen = false;
</script>

<UIShellContainer height="24rem" role="region" aria-label="Example app">
  <Header companyName="Acme" platformName="Cloud" bind:isSideNavOpen>
    <svelte:fragment slot="skipToContent">
      <SkipToContent />
    </svelte:fragment>
    <HeaderUtilities>
      <HeaderGlobalAction
        iconDescription="Settings"
        tooltipAlignment="end"
        icon={Settings}
      />
    </HeaderUtilities>
  </Header>
  <SideNav bind:isOpen={isSideNavOpen} border ariaLabel="Example app">
    <SideNavItems>
      <SideNavLink icon={Dashboard} text="Dashboard" href="#" isSelected />
      <SideNavLink icon={Rocket} text="Deployments" href="#" />
    </SideNavItems>
  </SideNav>
  <Content>
    <h3>Dashboard</h3>
    <p>Requests are up 4% since yesterday.</p>
  </Content>
</UIShellContainer>
