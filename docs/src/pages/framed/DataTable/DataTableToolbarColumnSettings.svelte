<script>
  import {
    applyColumnSettings,
    DataTable,
    LocalStorage,
    toColumnSettings,
    Toolbar,
    ToolbarColumnSettings,
    ToolbarContent,
  } from "carbon-components-svelte";

  const allHeaders = [
    { key: "id", value: "Order", width: "8rem", columnPinned: "start" },
    { key: "supplier", value: "Supplier", width: "13rem" },
    { key: "project", value: "Project", width: "13rem" },
    { key: "owner", value: "Owner", width: "10rem" },
    { key: "ordered", value: "Ordered", width: "10rem", columnHidden: true },
    { key: "status", value: "Status", width: "9rem" },
    {
      key: "amount",
      value: "Amount, USD",
      width: "9rem",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];
  const defaultSettings = toColumnSettings(allHeaders);
  let settings = defaultSettings;

  $: headers = applyColumnSettings(allHeaders, settings);

  const rows = [
    ["PO-48213", "Halden Components", "Data center refresh", "Ana Silva"],
    ["PO-48212", "Meridian Freight", "Inbound shipping", "Kofi Mensah"],
    ["PO-48211", "Kestrel Data Centers", "Colocation, Oslo", "Mei Tan"],
    ["PO-48210", "Orsa Cabling", "Office move", "Priya Rao"],
    ["PO-48209", "Lindqvist Power", "Backup generators", "Yusuf Demir"],
  ].map(([id, supplier, project, owner], i) => ({
    id,
    supplier,
    project,
    owner,
    ordered: `${18 - i} Dec 2026`,
    status: i % 2 ? "Draft" : "Approved",
    amount: 18400 - i * 2900,
  }));
</script>

<LocalStorage key="orders-columns" bind:value={settings} />

<DataTable title="Purchase orders" fixedLayout {headers} {rows}>
  <Toolbar>
    <ToolbarContent>
      <ToolbarColumnSettings
        {headers}
        {defaultSettings}
        lockedKeys={["id"]}
        on:change={({ detail }) => {
          settings = detail.settings;
        }}
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
