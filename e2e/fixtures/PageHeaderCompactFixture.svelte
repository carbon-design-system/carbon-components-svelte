<script lang="ts">
  import {
    Breadcrumb,
    BreadcrumbItem,
    Button,
    ButtonSet,
    Content,
    Header,
    PageHeader,
    Tab,
    TabContent,
    Tabs,
    Tag,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  if (params.get("theme") === "g100") {
    document.documentElement.classList.add("bx--g100");
  }
  const long = params.has("long");
  const stickyOffset = params.get("offset") ?? "stack";

  let stuck = false;
</script>

<Header companyName="IBM" platformName="Cloud" />
<Content style="padding: 0">
  <PageHeader
    sticky="compact"
    {stickyOffset}
    bind:stuck
    data-testid="header"
    title={long
      ? "billing-api-01-with-a-name-that-is-longer-than-a-phone"
      : "billing-api-01"}
    subtitle="4 vCPU, 16 GiB, Frankfurt"
  >
    <Breadcrumb slot="breadcrumb" noTrailingSlash>
      <BreadcrumbItem href="#instances">Instances</BreadcrumbItem>
    </Breadcrumb>
    <Tag slot="titleEnd" type="green" size="sm">Running</Tag>
    <ButtonSet slot="actions">
      <Button kind="tertiary">Restart</Button>
      <Button>Connect</Button>
    </ButtonSet>
    <Tabs slot="tabs">
      <Tab label="Overview" />
      <Tab label="Monitoring" />
    </Tabs>
    <TabContent>
      <Toolbar sticky stickyOffset="stack" data-testid="toolbar">
        <ToolbarContent>
          <ToolbarSearch labelText="Filter events" />
        </ToolbarContent>
      </Toolbar>
      <p data-testid="first">Stuck: {stuck}</p>
      {#each Array(60) as _, row}
        <p>Event {row + 1}</p>
      {/each}
    </TabContent>
    <TabContent>Monitoring</TabContent>
  </PageHeader>
</Content>
