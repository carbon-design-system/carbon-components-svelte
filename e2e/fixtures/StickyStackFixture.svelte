<script lang="ts">
  import {
    Content,
    Header,
    PageHeader,
    ShellBanner,
    SidePanel,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const sections = Array.from({ length: 8 }, (_, index) => ({
    id: `region-${index + 1}`,
    title: `Region ${index + 1}`,
  }));
</script>

{#if params.has("banner")}
  <ShellBanner
    data-testid="banner"
    kind="warning"
    title="Billing is read-only on Saturday."
    placement="above-header"
  />
{/if}
<Header companyName="IBM" platformName="Cloud" />
{#if params.has("panel")}
  <SidePanel open titleText="Filters" data-testid="panel" />
{/if}
<Content style="padding: 0">
  {#if params.has("content")}
    <ShellBanner
      sticky
      data-testid="content-banner"
      title="Prices change on Monday."
      style="margin: 0"
    />
  {/if}
  <PageHeader
    sticky
    stickyOffset="stack"
    data-testid="page-header"
    title="Databases"
    subtitle="Manage your database instances"
  />
  <Toolbar sticky stickyOffset="stack" data-testid="toolbar">
    <ToolbarContent>
      <ToolbarSearch labelText="Filter regions" />
    </ToolbarContent>
  </Toolbar>
  <a href="#region-6" data-testid="link">Region 6</a>
  {#each sections as section (section.id)}
    <section id={section.id} style:height="320px">
      <h2>{section.title}</h2>
    </section>
  {/each}
</Content>
