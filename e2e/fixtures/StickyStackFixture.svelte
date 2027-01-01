<script lang="ts">
  import {
    Content,
    DiffViewer,
    Header,
    Modal,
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

{#if params.has("modal")}
  <Modal open passiveModal hasScrollingContent modalHeading="Review">
    <div data-testid="lead" style:height="40px">Two bars in one dialog</div>
    <Toolbar sticky stickyOffset="stack" data-testid="modal-toolbar">
      <ToolbarContent>
        <ToolbarSearch labelText="Filter files" />
      </ToolbarContent>
    </Toolbar>
    <DiffViewer
      fileName="regions.txt"
      oldText=""
      newText={Array.from({ length: 80 }, (_, i) => `Region ${i}`).join("\n")}
    />
  </Modal>
{/if}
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
