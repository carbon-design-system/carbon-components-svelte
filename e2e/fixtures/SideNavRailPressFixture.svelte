<script lang="ts">
  import {
    BadgeIndicator,
    Content,
    Header,
    SideNav,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  const params = new URLSearchParams(window.location.search);
  let isOpen = params.has("open");
  let page = "#instances";

  const compute = [
    { href: "#instances", text: "Instances" },
    { href: "#images", text: "Images" },
    { href: "#snapshots", text: "Snapshots" },
  ];
  const data = [
    { href: "#databases", text: "Databases" },
    { href: "#backups", text: "Backups" },
  ];

  if (params.has("rtl")) document.documentElement.dir = "rtl";
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen={isOpen} />
<SideNav rail railTrigger="press" bind:isOpen ariaLabel="Pages">
  <SideNavItems>
    <SideNavLink
      icon={Dashboard}
      text="Overview"
      href="#overview"
      isSelected={page === "#overview"}
      on:click={() => (page = "#overview")}
    />
    <SideNavMenu icon={Chip} text="Compute">
      {#each compute as item (item.href)}
        <SideNavMenuItem
          {...item}
          isSelected={page === item.href}
          on:click={() => (page = item.href)}
        />
      {/each}
    </SideNavMenu>
    <SideNavMenu
      icon={DataBase}
      text="Data"
      badgeDescription="2 need attention"
    >
      <BadgeIndicator slot="badge" count={2} />
      {#each data as item (item.href)}
        <SideNavMenuItem
          {...item}
          isSelected={page === item.href}
          on:click={() => (page = item.href)}
        />
      {/each}
    </SideNavMenu>
    <SideNavLink
      icon={Settings}
      text="Settings"
      href="#settings"
      isSelected={page === "#settings"}
      on:click={() => (page = "#settings")}
    />
  </SideNavItems>
</SideNav>
<Content>
  <p>Compute</p>
  <h1>Instances</h1>
  <button type="button">Create instance</button>
</Content>
