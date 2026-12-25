<script lang="ts">
  import {
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderNavMenu,
    HeaderSideNavItems,
    SideNav,
    SideNavItems,
    SideNavLink,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  /** `?menubar` draws the menu bar, which has to look the same. */
  const links = !params.has("menubar");
  const current = params.get("current") ?? "Catalog";

  const theme = params.get("theme");
  if (theme) document.documentElement.setAttribute("theme", theme);

  const pages = ["Catalog", "Docs", "Support"];
  const manage = ["Access", "Budgets", "Payment"];

  let isSideNavOpen = false;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <HeaderNav aria-label="IBM Cloud" {links}>
    {#each pages as text (text)}
      <HeaderNavItem href="#{text}" {text} isSelected={text === current} />
    {/each}
    <HeaderNavMenu text="Manage">
      {#each manage as text (text)}
        <HeaderNavItem href="#{text}" {text} isSelected={text === current} />
      {/each}
    </HeaderNavMenu>
  </HeaderNav>
</Header>

<SideNav bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <HeaderSideNavItems hasDivider {links}>
      {#each pages as text (text)}
        <HeaderNavItem href="#{text}" {text} isSelected={text === current} />
      {/each}
      <HeaderNavMenu text="Manage">
        {#each manage as text (text)}
          <HeaderNavItem href="#{text}" {text} isSelected={text === current} />
        {/each}
      </HeaderNavMenu>
    </HeaderSideNavItems>
    <SideNavLink href="#Dashboard" text="Dashboard" />
  </SideNavItems>
</SideNav>

<Content>
  <h1>Catalog</h1>
</Content>
