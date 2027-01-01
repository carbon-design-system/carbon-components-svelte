<script>
  import {
    Box,
    Button,
    DataTable,
    Dropdown,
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

  const protocols = [
    { id: "all", text: "All" },
    { id: "HTTP", text: "HTTP" },
    { id: "HTTPS", text: "HTTPS" },
  ];

  let collapsed = false;
  let protocol = "all";

  $: shownRows =
    protocol === "all" ? rows : rows.filter((row) => row.protocol === protocol);
</script>

<Box maxWidth="20rem">
  <DataTable title="Load balancers" {headers} rows={shownRows}>
    <Toolbar overflow="popover" bind:collapsed>
      <ToolbarSearch persistent shouldFilterRows />
      <ToolbarContent>
        <Dropdown
          type="inline"
          labelText="Protocol"
          hideLabel={!collapsed}
          items={protocols}
          bind:selectedId={protocol}
        />
        <Button>Create balancer</Button>
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</Box>
