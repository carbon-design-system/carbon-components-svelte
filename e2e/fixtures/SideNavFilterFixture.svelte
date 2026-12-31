<script lang="ts">
  import {
    BadgeIndicator,
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderSideNavItems,
    SideNav,
    SideNavFilter,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  const rail = new URLSearchParams(location.search).get("rail");

  let isOpen = false;
  let page = "#images";

  const groups = [
    {
      text: "Compute",
      icon: Chip,
      pages: ["Instances", "Images", "Snapshots", "Placement groups"],
    },
    {
      text: "Storage and data",
      icon: DataBase,
      count: 2,
      pages: ["Volumes", "Object storage", "Databases", "Database backups"],
    },
    {
      text: "Billing",
      icon: Receipt,
      pages: ["Invoices", "Budgets", "Cost and usage reports by department"],
    },
  ].map((group) => ({
    ...group,
    pages: group.pages.map((text) => ({
      text,
      href: `#${text.toLowerCase().replaceAll(" ", "-")}`,
    })),
  }));
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen={isOpen}>
  <HeaderNav aria-label="Sections">
    <HeaderNavItem href="#docs" text="Docs" />
    <HeaderNavItem href="#support" text="Support" />
  </HeaderNav>
</Header>
<SideNav
  rail={rail !== null}
  railTrigger={rail === "press" ? "press" : "hover"}
  bind:isOpen
  ariaLabel="Pages"
>
  <SideNavFilter>
    <SideNavItems>
      <HeaderSideNavItems hasDivider>
        <HeaderNavItem href="#docs" text="Docs" />
        <HeaderNavItem href="#support" text="Support" />
      </HeaderSideNavItems>
      <SideNavLink
        icon={Dashboard}
        text="Overview"
        href="#overview"
        isSelected={page === "#overview"}
        on:click={() => (page = "#overview")}
      />
      {#each groups as group (group.text)}
        <SideNavMenu
          icon={group.icon}
          text={group.text}
          badgeDescription={group.count ? "2 need attention" : undefined}
        >
          <svelte:fragment slot="badge">
            {#if group.count}
              <BadgeIndicator count={group.count} />
            {/if}
          </svelte:fragment>
          {#each group.pages as item (item.href)}
            <SideNavMenuItem
              {...item}
              isSelected={page === item.href}
              on:click={() => (page = item.href)}
            />
          {/each}
        </SideNavMenu>
      {/each}
      <SideNavLink
        icon={Settings}
        text="Settings"
        href="#settings"
        isSelected={page === "#settings"}
        on:click={() => (page = "#settings")}
      />
    </SideNavItems>
  </SideNavFilter>
</SideNav>
<Content>
  <h1>{page.slice(1)}</h1>
</Content>
