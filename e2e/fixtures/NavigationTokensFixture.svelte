<script lang="ts">
  import {
    Checkbox,
    Content,
    ContentSwitcher,
    DataTable,
    Header,
    HeaderGlobalAction,
    HeaderNav,
    HeaderNavItem,
    HeaderNavMenu,
    HeaderUtilities,
    Switch,
    Tab,
    TabContent,
    Tabs,
    Tag,
  } from "carbon-components-svelte";
  import Search from "carbon-icons-svelte/lib/Search.svelte";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("navigation-tokens");

  const headers = [
    { key: "branch", value: "Branch" },
    { key: "city", value: "City" },
    { key: "letters", value: "Letters" },
    { key: "sent", value: "Sent" },
  ] as const;
  const rows = [
    {
      id: "aarhus",
      branch: "Aarhus C",
      city: "Aarhus",
      letters: 1840,
      sent: 1840,
    },
    {
      id: "bergen",
      branch: "Bryggen",
      city: "Bergen",
      letters: 960,
      sent: 412,
    },
    { id: "malmo", branch: "Triangeln", city: "Malmö", letters: 2215, sent: 0 },
  ];
</script>

<Header companyName="Nordhavn" platformName="Statements">
  <HeaderNav aria-label="Statements">
    <HeaderNavItem href="#today" text="Today" isSelected />
    <HeaderNavItem href="#branches" text="Branches" />
    <HeaderNavMenu text="Reports" expanded>
      <HeaderNavItem href="#month" text="This month" />
      <HeaderNavItem href="#year" text="This year" />
    </HeaderNavMenu>
  </HeaderNav>
  <HeaderUtilities>
    <HeaderGlobalAction iconDescription="Find a branch" icon={Search} />
  </HeaderUtilities>
</Header>
<Content>
  <div class="page">
    <Tabs>
      <Tab label="Letters" />
      <Tab label="Branches" />
      <Tab label="Errors" />
      <Tab label="Archive" disabled />
      <svelte:fragment slot="content">
        <TabContent>5,015 letters for tonight</TabContent>
        <TabContent>3 branches</TabContent>
        <TabContent>No errors</TabContent>
        <TabContent>Nothing yet</TabContent>
      </svelte:fragment>
    </Tabs>
    <Tabs size="sm">
      <Tab label="Print" />
      <Tab label="Post" />
      <svelte:fragment slot="content">
        <TabContent>Printed in Odense</TabContent>
        <TabContent>Posted at 05:00</TabContent>
      </svelte:fragment>
    </Tabs>
    <ContentSwitcher selectedIndex={1}>
      <Switch text="Night" />
      <Switch text="Week" />
      <Switch text="Month" />
    </ContentSwitcher>
    <div class="table">
      <DataTable
        sortable
        sortKey="letters"
        sortDirection="descending"
        title="Letters by branch"
        headers={[
          { ...headers[0], columnPinned: "start", width: "9rem" },
          ...headers.slice(1).map((header) => ({ ...header, width: "9rem" })),
        ]}
        {rows}
      />
    </div>
    <div class="table" data-testid="letters">
      <DataTable
        radio
        selectedRowIds={["bergen"]}
        headers={headers.slice(0, 2)}
        {rows}
      >
        <svelte:fragment slot="cell" let:cell>
          {#if cell.key === "branch"}
            <Tag type="blue">{cell.value}</Tag>
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
      <Checkbox checked labelText="Print both sides" />
      <Checkbox indeterminate labelText="Post at night" />
    </div>
  </div>
</Content>

<style>
  :global(.navigation-tokens) {
    --ccs-bar-fill: #161616;
    --ccs-header-text: #f4f4f4;
    --ccs-header-text-quiet: #c6c6c6;
    --ccs-header-mark: #f1c21b;
    --ccs-header-line: #393939;
    --ccs-header-hover: #393939;
    --ccs-header-focus: #f1c21b;
    --ccs-panel-fill: linear-gradient(
      var(--cds-layer-01),
      var(--cds-background)
    );
    --ccs-panel-color: var(--cds-background);
    --ccs-panel-edge: 1px solid var(--cds-border-subtle);
    --ccs-table-head: transparent;
    --ccs-table-row: transparent;
    --ccs-table-sorted: var(--cds-layer-selected);
    --ccs-table-edge: 2px solid var(--cds-border-strong);
    --ccs-table-line: transparent;
    --ccs-table-pad: 0.375rem;
    --ccs-header-height: 2.5rem;
    --ccs-mark-size: 0.875rem;
    --ccs-tag-edge: inset 0 0 0 1px currentcolor;
    --ccs-tab-rail: 0px;
    --ccs-tab-line: 0px;
    --ccs-tab-fill: var(--cds-layer-selected);
    --ccs-tab-radius: 1.25rem;
    --ccs-switcher-line: var(--cds-border-subtle);
    --ccs-switcher-selected: var(--cds-layer-selected);
    --ccs-switcher-text: var(--cds-text-primary);
  }

  .page {
    display: grid;
    padding-block-start: 6rem;
    gap: 1.5rem;
  }

  .table {
    max-width: 24rem;
  }
</style>
