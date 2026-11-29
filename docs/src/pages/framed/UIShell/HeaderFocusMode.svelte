<script>
  import {
    Column,
    Content,
    Grid,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    Row,
    SessionStorage,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
  } from "carbon-components-svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";

  let isSideNavOpen = false;
  let focusMode = false;
</script>

<SessionStorage key="focus-mode" bind:value={focusMode} />

<Header
  companyName="IBM"
  platformName="Docs"
  bind:isSideNavOpen
  bind:focusMode
  on:focus-mode:change={(event) => console.log(event.detail)}
>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Focus mode"
      tooltipAlign="bottom-end"
      icon={Maximize}
      aria-pressed={focusMode}
      shortcut="mod+."
      on:click={() => (focusMode = !focusMode)}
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
