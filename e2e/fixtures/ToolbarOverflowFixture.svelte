<script lang="ts">
  import {
    Button,
    ContentSwitcher,
    DataTable,
    Switch,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    ToolbarMenu,
    ToolbarMenuItem,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
  ] as const;

  const rows = [
    { id: "a", name: "Load balancer 1", protocol: "HTTP", port: 443 },
    { id: "b", name: "Load balancer 2", protocol: "HTTP", port: 80 },
    { id: "c", name: "Load balancer 3", protocol: "TCP", port: 3000 },
  ];

  let collapsed = false;
  let protocol = 0;
  let selectedRowIds: string[] = [];
</script>

<!--
  `Toolbar overflow="popover"`. The tests narrow each frame to collapse its
  content into the popover. A persistent search sits before the content in
  both, so it stays in the row.
-->
<div data-testid="table-frame">
  <DataTable
    title="Load balancers"
    {headers}
    {rows}
    batchSelection
    bind:selectedRowIds
  >
    <Toolbar overflow="popover" bind:collapsed>
      <ToolbarBatchActions>
        <Button>Restart</Button>
      </ToolbarBatchActions>
      <ToolbarSearch persistent labelText="Search load balancers" />
      <ToolbarContent>
        <ToolbarMenu iconDescription="Table settings">
          <ToolbarMenuItem>Restart all</ToolbarMenuItem>
          <ToolbarMenuItem>API documentation</ToolbarMenuItem>
        </ToolbarMenu>
        <ContentSwitcher
          size="lg"
          autoWidth
          labelText="Protocol"
          hideLabel={!collapsed}
          bind:selectedIndex={protocol}
        >
          <Switch text="All" />
          <Switch text="HTTP" />
          <Switch text="TCP" />
        </ContentSwitcher>
        <Button kind="ghost">Export</Button>
        <Button>Create balancer</Button>
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</div>
<p data-testid="collapsed">{collapsed}</p>
<p data-testid="protocol">{protocol}</p>

<div data-testid="small-frame">
  <Toolbar overflow="popover" size="sm" ariaLabel="Icon preview">
    <ToolbarSearch persistent labelText="Search icons" />
    <ToolbarContent>
      <ContentSwitcher size="sm" autoWidth>
        <Switch text="Filled" />
        <Switch text="Outline" />
      </ContentSwitcher>
      <Button kind="ghost" size="small">Download all</Button>
    </ToolbarContent>
  </Toolbar>
</div>
