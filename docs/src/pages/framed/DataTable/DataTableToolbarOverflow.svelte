<script>
  import {
    Box,
    Button,
    DataTable,
    Slider,
    Stack,
    Toolbar,
    ToolbarContent,
    ToolbarMenu,
    ToolbarMenuItem,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
    { key: "port", value: "Port" },
    { key: "rule", value: "Rule" },
  ];

  const rows = [
    {
      id: "a",
      name: "Load Balancer 3",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin",
    },
    {
      id: "b",
      name: "Load Balancer 1",
      protocol: "HTTP",
      port: 443,
      rule: "Round robin",
    },
    {
      id: "c",
      name: "Load Balancer 2",
      protocol: "HTTP",
      port: 80,
      rule: "DNS delegation",
    },
    {
      id: "d",
      name: "Load Balancer 6",
      protocol: "HTTP",
      port: 3000,
      rule: "Round robin",
    },
  ];

  let width = 720;
</script>

<Stack gap={6}>
  <Slider
    labelText="Table width"
    min={320}
    max={960}
    step={8}
    bind:value={width}
  />
  <Box maxWidth={width}>
    <DataTable
      title="Load balancers"
      description="Your organization's active load balancers."
      {headers}
      {rows}
    >
      <Toolbar overflow="popover">
        <ToolbarSearch persistent shouldFilterRows />
        <ToolbarContent>
          <ToolbarMenu>
            <ToolbarMenuItem primaryFocus>Restart all</ToolbarMenuItem>
            <ToolbarMenuItem
              href="https://cloud.ibm.com/docs/loadbalancer-service"
            >
              API documentation
            </ToolbarMenuItem>
            <ToolbarMenuItem hasDivider danger>Stop all</ToolbarMenuItem>
          </ToolbarMenu>
          <Button kind="ghost">Export</Button>
          <Button>Create balancer</Button>
        </ToolbarContent>
      </Toolbar>
    </DataTable>
  </Box>
</Stack>
