<script lang="ts">
  import {
    Content,
    Header,
    SideNav,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
  } from "carbon-components-svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Kubernetes from "carbon-icons-svelte/lib/Kubernetes.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  let isSideNavOpen = false;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen />
<SideNav
  bind:isOpen={isSideNavOpen}
  rail
  enterDelayMs={500}
  leaveDelayMs={500}
  ariaLabel="Side navigation"
>
  <SideNavItems>
    <SideNavLink icon={Dashboard} text="Dashboard" href="#dashboard" />
    <SideNavMenu icon={Kubernetes} text="Kubernetes" expanded>
      <SideNavMenuItem href="#clusters" text="Clusters" />
      <SideNavMenuItem href="#registry" text="Container registry" />
    </SideNavMenu>
    <SideNavMenu icon={DataBase} text="Storage">
      <SideNavMenuItem href="#volumes" text="Volumes" isSelected />
      <SideNavMenuItem href="#backups" text="Backups" />
    </SideNavMenu>
    <SideNavLink icon={Settings} text="Settings" href="#settings" />
  </SideNavItems>
</SideNav>
<Content>Content</Content>
