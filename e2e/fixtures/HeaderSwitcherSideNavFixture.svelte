<script lang="ts">
  import {
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderSwitcher,
    matchWords,
    ProfileMenuItem,
    ProfileMenuList,
    SideNav,
    SideNavFilter,
    SideNavItems,
    SideNavLink,
    UIShellContainer,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";

  const params = new URLSearchParams(location.search);
  const breakpoint = params.has("breakpoint")
    ? Number(params.get("breakpoint"))
    : undefined;
  const count = Number(params.get("count") ?? 30);
  const teams = ["Finance", "Retail", "Logistics"];
  const places = ["Europe", "Germany", "France", "Spain", "Italy"];

  const items = Array.from({ length: count }, (_, i) => ({
    id: `a${i}`,
    text: `${teams[Math.floor(i / 5) % 3]} ${places[i % 5]}`,
    description: params.has("one-line") ? undefined : `${2041177 + 7919 * i}`,
    href: params.has("links") ? `#account-${i}` : undefined,
  }));
  if (params.has("long") && items[0]) {
    items[0].text =
      "Umbrella Regional Distribution and Logistics Cooperative of Lower Saxony";
  }

  const boxed = params.get("boxed");
  let isSideNavOpen = false;
  let selectedId = "a0";
  let recentIds: ReadonlyArray<string> = ["a7", "a3"];
</script>

{#if boxed}
  <div style="width: {boxed}px">
    <UIShellContainer height="30rem">
      <Header
        companyName="IBM"
        platformName="Cloud"
        expansionBreakpoint={breakpoint}
        bind:isSideNavOpen
      >
        <HeaderSwitcher
          hideWithNav
          {items}
          search={matchWords}
          bind:selectedId
          bind:recentIds
        />
        <HeaderNav aria-label="Main">
          <HeaderNavItem href="#docs" text="Docs" />
        </HeaderNav>
      </Header>
      <SideNav
        ariaLabel="Pages"
        expansionBreakpoint={breakpoint}
        rail={params.has("rail")}
        bind:isOpen={isSideNavOpen}
      >
        <HeaderSwitcher
          labelText="Account"
          {items}
          search={matchWords}
          searchLabelText="Name or number"
          bind:selectedId
          bind:recentIds
          on:select={(event) => {
            if (params.has("cancel")) event.preventDefault();
          }}
        >
          <ProfileMenuList>
            <ProfileMenuItem icon={Add}>Create account</ProfileMenuItem>
          </ProfileMenuList>
        </HeaderSwitcher>
        <SideNavFilter>
          <SideNavItems>
            {#each ["Overview", "Instances", "Images", "Settings"] as text (text)}
              <SideNavLink icon={Dashboard} href="#{text}" {text} />
            {/each}
          </SideNavItems>
        </SideNavFilter>
      </SideNav>
      <Content>
        <h1>Overview</h1>
        <p>Selected: <span data-testid="selected">{selectedId}</span></p>
      </Content>
    </UIShellContainer>
  </div>
{:else}
  <Header
    companyName="IBM"
    platformName="Cloud"
    expansionBreakpoint={breakpoint}
    bind:isSideNavOpen
  >
    <HeaderSwitcher
      hideWithNav
      {items}
      search={matchWords}
      bind:selectedId
      bind:recentIds
    />
    <HeaderNav aria-label="Main">
      <HeaderNavItem href="#docs" text="Docs" />
    </HeaderNav>
  </Header>
  <SideNav
    ariaLabel="Pages"
    expansionBreakpoint={breakpoint}
    rail={params.has("rail")}
    bind:isOpen={isSideNavOpen}
  >
    <HeaderSwitcher
      labelText="Account"
      {items}
      search={matchWords}
      searchLabelText="Name or number"
      bind:selectedId
      bind:recentIds
      on:select={(event) => {
        if (params.has("cancel")) event.preventDefault();
      }}
    >
      <ProfileMenuList>
        <ProfileMenuItem icon={Add}>Create account</ProfileMenuItem>
      </ProfileMenuList>
    </HeaderSwitcher>
    <SideNavFilter>
      <SideNavItems>
        {#each ["Overview", "Instances", "Images", "Settings"] as text (text)}
          <SideNavLink icon={Dashboard} href="#{text}" {text} />
        {/each}
      </SideNavItems>
    </SideNavFilter>
  </SideNav>
  <Content>
    <h1>Overview</h1>
    <p>Selected: <span data-testid="selected">{selectedId}</span></p>
  </Content>
{/if}
