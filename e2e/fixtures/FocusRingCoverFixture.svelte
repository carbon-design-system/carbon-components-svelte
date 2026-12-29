<script lang="ts">
  import {
    CodeSnippet,
    ComboButton,
    ContainedList,
    ContainedListItem,
    DataTable,
    HeaderNavItem,
    InlineNotification,
    MenuItem,
    Pagination,
    ProgressIndicator,
    ProgressStep,
    SideNav,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
    Tab,
    Tabs,
    Tile,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const code = Array.from({ length: 24 }, (_, i) => `line ${i + 1}`).join("\n");
  const files = [
    { title: "long.txt", code },
    { title: "main.ts", code: "const a = 1;" },
  ];
  const headers = [
    { key: "name", value: "Name" },
    { key: "region", value: "Region" },
  ] as const;
  const rows = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    name: `orders-${i}`,
    region: "eu-de",
  }));
</script>

<!-- Controls with something drawn over an edge of their focus ring. -->
<div class="cases">
  <SideNav fixed isOpen aria-label="Main">
    <SideNavItems>
      <SideNavLink text="Current link" href="#link" isSelected />
      <SideNavMenu text="Closed menu">
        <SideNavMenuItem text="Hidden item" href="#hidden" isSelected />
      </SideNavMenu>
      <SideNavMenu text="Open menu" expanded>
        <SideNavMenuItem text="Current item" href="#item" isSelected />
      </SideNavMenu>
      <HeaderNavItem text="Header item" href="#header" isSelected />
    </SideNavItems>
  </SideNav>

  <ProgressIndicator>
    <ProgressStep label="Across current" />
    <ProgressStep label="Across next" />
  </ProgressIndicator>
  <ProgressIndicator vertical>
    <ProgressStep label="Down current" />
    <ProgressStep label="Down next" secondaryLabel="Optional" />
  </ProgressIndicator>

  <Tile data-testid="table">
    <DataTable title="Databases" stickyHeader {headers} {rows}>
      <Toolbar>
        <ToolbarContent><ToolbarSearch persistent /></ToolbarContent>
      </Toolbar>
    </DataTable>
    <Pagination totalItems={20} />
  </Tile>
  <CodeSnippet data-testid="snippet" type="multi" {code} />
  <CodeSnippet
    data-testid="snippet-lines"
    type="multi"
    {code}
    lineNumbers
    highlightLines="1-2"
  />
  <CodeSnippet data-testid="snippet-files" type="multi" {files} />
  <CodeSnippet data-testid="snippet-preview" type="multi" {code}>
    <svelte:fragment slot="preview">Preview</svelte:fragment>
  </CodeSnippet>

  <ComboButton labelText="Save">
    <MenuItem labelText="Save as" />
  </ComboButton>
  <Tabs type="container" selected={2}>
    <Tab label="Usage" />
    <Tab label="Access" />
    <Tab label="Billing" />
  </Tabs>
  <Tabs type="container" dismissible selected={2}>
    <Tab label="Closable usage" />
    <Tab label="Closable access" />
    <Tab label="Closable billing" />
  </Tabs>
  <ContainedList labelText="Jobs">
    <ContainedListItem interactive>orders-nightly</ContainedListItem>
    <ContainedListItem interactive selected>orders-weekly</ContainedListItem>
  </ContainedList>
  <InlineNotification
    lowContrast
    kind="info"
    title="Maintenance on Sunday"
    closeButtonDescription="Close notice"
  />
</div>

<style>
  .cases {
    display: grid;
    box-sizing: border-box;
    max-width: 30rem;
    padding: 1rem;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
  }

  @media (min-width: 66rem) {
    .cases {
      margin-inline-start: 17rem;
    }
  }
</style>
