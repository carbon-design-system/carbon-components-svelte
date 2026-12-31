<script>
  import {
    Breakpoint,
    Content,
    Header,
    HeaderAction,
    HeaderGlobalAction,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderSwitcher,
    HeaderUtilities,
    ProfileMenu,
    ProfileMenuItem,
    ProfileMenuList,
    SideNav,
    SideNavItems,
    SideNavLink,
    ThemeZone,
    UIShellContainer,
  } from "carbon-components-svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";

  const params = new URLSearchParams(location.search);
  const switcher = params.get("switcher");
  const long = params.get("long");
  const accounts = Array.from({ length: 14 }, (_, id) => ({
    id,
    text: `Account ${id + 1}`,
    description: `${2041177 + 7919 * id}`,
  }));

  let expanded = false;
  let wideOpen = false;
  let narrowOpen = false;
  let width = 256;
</script>

<div style="height: 12rem">Page above the shells</div>

<div style="width: 1200px">
  <UIShellContainer
    bind:expanded
    height="24rem"
    data-testid="wide"
    role="region"
    aria-label="Wide app"
  >
    <Header
      companyName="Acme"
      platformName="Wide"
      bind:isSideNavOpen={wideOpen}
    >
      <HeaderUtilities>
        {#if switcher === "wide"}
          <HeaderSwitcher items={accounts} selectedId={0} />
        {/if}
        <HeaderGlobalAction
          iconDescription={expanded ? "Return to page" : "Expand"}
          tooltipAlignment="end"
          icon={Maximize}
          on:click={() => (expanded = !expanded)}
        />
      </HeaderUtilities>
    </Header>
    <SideNav resizable bind:width bind:isOpen={wideOpen} ariaLabel="Wide nav">
      <SideNavItems>
        <SideNavLink href="#wide" text="Wide link" />
      </SideNavItems>
    </SideNav>
    <Content>
      <Breakpoint let:size
        ><span data-testid="wide-size">{size}</span></Breakpoint
      >
      <div style="height: 60rem">Wide content</div>
    </Content>
  </UIShellContainer>
</div>

<div style="width: 600px; margin-top: 2rem">
  <ThemeZone theme="g100"
    ><UIShellContainer
      height="20rem"
      data-testid="narrow"
      role="region"
      aria-label="Narrow app"
    >
      <Header
        companyName="Acme"
        platformName="Narrow"
        bind:isSideNavOpen={narrowOpen}
      >
        {#if switcher === "narrow"}
          <HeaderSwitcher items={accounts} selectedId={0} />
        {/if}
        <HeaderUtilities>
          {#if long === "ProfileMenu"}
            <ProfileMenu>
              <ProfileMenuList>
                {#each accounts as { id, text } (id)}
                  <ProfileMenuItem>{text}</ProfileMenuItem>
                {/each}
              </ProfileMenuList>
            </ProfileMenu>
          {:else if long === "HeaderAction"}
            <HeaderAction anchored transition={false}>
              <HeaderPanelLinks>
                {#each accounts as { id, text } (id)}
                  <HeaderPanelLink href="#{id}">{text}</HeaderPanelLink>
                {/each}
              </HeaderPanelLinks>
            </HeaderAction>
          {/if}
        </HeaderUtilities>
      </Header>
      <SideNav bind:isOpen={narrowOpen} ariaLabel="Narrow nav">
        <SideNavItems>
          <SideNavLink href="#narrow" text="Narrow link" />
        </SideNavItems>
      </SideNav>
      <Content>
        <Breakpoint let:size
          ><span data-testid="narrow-size">{size}</span></Breakpoint
        >
      </Content>
    </UIShellContainer></ThemeZone
  >
</div>

<div style="height: 150vh">Page below the shells</div>
