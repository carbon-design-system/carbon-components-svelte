<script>
  import {
    Breadcrumb,
    BreadcrumbItem,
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

  const trail = [
    { id: "kubernetes", href: "/kubernetes", text: "Kubernetes" },
    { id: "clusters", href: "/kubernetes/clusters", text: "Clusters" },
  ];

  let isSideNavOpen = false;

  const activeId = trail[trail.length - 1].id;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<SideNav bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <SideNavLink href="/dashboard" text="Dashboard" />
    <SideNavMenu text="Kubernetes">
      <SideNavMenuItem
        href="/kubernetes/clusters"
        text="Clusters"
        isSelected={activeId === "clusters"}
      />
      <SideNavMenuItem href="/kubernetes/worker-pools" text="Worker pools" />
      <SideNavMenuItem href="/kubernetes/registry" text="Container registry" />
    </SideNavMenu>
  </SideNavItems>
</SideNav>

<Content>
  <Grid>
    <Row>
      <Column>
        <Breadcrumb noTrailingSlash>
          {#each trail as step, index (step.id)}
            <BreadcrumbItem
              href={step.href}
              isCurrentPage={index === trail.length - 1}
            >
              {step.text}
            </BreadcrumbItem>
          {/each}
        </Breadcrumb>
        <h1>Clusters</h1>
      </Column>
    </Row>
  </Grid>
</Content>
