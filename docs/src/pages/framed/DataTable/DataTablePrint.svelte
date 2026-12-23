<script>
  import {
    Button,
    DataTable,
    Pagination,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";
  import Printer from "carbon-icons-svelte/lib/Printer.svelte";

  const suppliers = ["Acme Metals", "Globex Tools", "Initech Paper"];
  const sites = ["Poughkeepsie", "Rochester", "Dublin", "Toronto"];

  const headers = [
    { key: "id", value: "Order", print: 80 },
    { key: "supplier", value: "Supplier", print: 152 },
    { key: "status", value: "Status" },
    { key: "ordered", value: "Ordered" },
    { key: "amount", value: "Amount", display: (amount) => `$${amount}` },
    { key: "site", value: "Site", print: 128 },
    { key: "center", value: "Cost center" },
    { key: "contract", value: "Contract" },
  ];
  const rows = Array.from({ length: 60 }, (_, i) => ({
    id: `PO-${1000 + i}`,
    supplier: suppliers[i % 3],
    status: i % 4 === 0 ? "In review" : "Approved",
    ordered: `Nov ${30 - Math.floor(i / 2)}, 2026`,
    amount: 1200 + ((i * 37) % 90) * 25,
    site: sites[i % 4],
    center: `CC-${4100 + (i % 7)}`,
    contract: `MA-${100 + i}`,
  }));

  let page = 1;
  let pageSize = 5;
</script>

<DataTable
  sortable
  title="Purchase orders"
  print={{ about: "all sites, November 2026" }}
  {headers}
  {rows}
  {page}
  {pageSize}
>
  <Toolbar>
    <ToolbarContent>
      <Button
        kind="ghost"
        icon={Printer}
        iconDescription="Print {rows.length} orders"
        tooltipAlignment="end"
        on:click={() => window.print()}
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
<Pagination
  totalItems={rows.length}
  pageSizes={[5, 10, 20]}
  bind:page
  bind:pageSize
/>
