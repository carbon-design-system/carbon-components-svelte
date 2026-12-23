<script>
  import {
    Content,
    DataTable,
    Header,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const regions = ["Americas", "EMEA", "APAC"];

  const headers = [
    { key: "name", value: "Cost center" },
    { key: "region", value: "Region" },
    { key: "plan", value: "Plan, USD", columnAlign: "end" },
    { key: "actual", value: "Actual, USD", columnAlign: "end" },
  ];

  const rows = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    name: `CC-${4100 + i}`,
    region: regions[i % 3],
    plan: 12000 + i * 350,
    actual: 11800 + i * 362,
  }));
</script>

<Header companyName="IBM" platformName="Budget" />
<Content>
  <DataTable sortable stickyHeader="page" title="Cost centers" {headers} {rows}>
    <Toolbar sticky>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</Content>
