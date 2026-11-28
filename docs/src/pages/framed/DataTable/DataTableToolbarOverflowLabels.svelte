<script>
  import {
    Box,
    Button,
    ContentSwitcher,
    DataTable,
    Switch,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
  ];

  const rows = [
    { id: "a", name: "Load Balancer 3", protocol: "HTTP", port: 3000 },
    { id: "b", name: "Load Balancer 1", protocol: "HTTPS", port: 443 },
    { id: "c", name: "Load Balancer 2", protocol: "HTTP", port: 80 },
    { id: "d", name: "Load Balancer 6", protocol: "HTTPS", port: 8443 },
  ];

  const protocols = ["All", "HTTP", "HTTPS"];

  let collapsed = false;
  let selectedIndex = 0;

  $: shownRows =
    selectedIndex === 0
      ? rows
      : rows.filter((row) => row.protocol === protocols[selectedIndex]);
</script>

<Box maxWidth="28rem">
  <DataTable title="Load balancers" {headers} rows={shownRows}>
    <Toolbar overflow="popover" bind:collapsed>
      <ToolbarSearch persistent shouldFilterRows />
      <ToolbarContent>
        <ContentSwitcher
          size="lg"
          autoWidth
          labelText="Protocol"
          hideLabel={!collapsed}
          bind:selectedIndex
        >
          {#each protocols as protocol (protocol)}
            <Switch text={protocol} />
          {/each}
        </ContentSwitcher>
        <Button>Create balancer</Button>
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</Box>
