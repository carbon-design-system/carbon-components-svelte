<script>
  import {
    Column,
    Content,
    Grid,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    Row,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
  } from "carbon-components-svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";
  import Minimize from "carbon-icons-svelte/lib/Minimize.svelte";

  let isSideNavOpen = false;
  let immersive = false;
</script>

<Header
  companyName="IBM"
  platformName="Docs"
  bind:isSideNavOpen
  bind:immersive
  on:immersive:change={(event) => console.log(event.detail)}
>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Focus mode"
      tooltipAlignment="end"
      icon={immersive ? Minimize : Maximize}
      aria-pressed={immersive}
      shortcut="mod+shift+f"
      on:click={() => (immersive = !immersive)}
    />
  </HeaderUtilities>
</Header>

<SideNav bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <SideNavLink href="/guides" text="Guides" isSelected />
    <SideNavLink href="/api" text="API reference" />
    <SideNavLink href="/release-notes" text="Release notes" />
  </SideNavItems>
</SideNav>

<Content>
  <Grid>
    <Row>
      <Column>
        <h1>Migrating to managed databases</h1>
        <p>
          Plan the cutover for a weekend window. Export each schema, restore it
          into the managed instance, and point the application's connection
          string at the new endpoint once replication has caught up.
        </p>
        <p>
          Keep the old instance read-only for a week, so a rollback only needs
          the connection string changed back.
        </p>
      </Column>
    </Row>
  </Grid>
</Content>
