<script>
  import {
    Button,
    DataTable,
    TableFilters,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import { ColumnProfile } from "carbon-components-svelte/viz";
  import ChartHistogram from "carbon-icons-svelte/lib/ChartHistogram.svelte";

  const SUPPLIERS = [
    "Brightwater Security",
    "Castell Office Supply",
    "Halden Components",
    "Kestrel Data Centers",
    "Lindqvist Power",
    "Meridian Freight",
    "Nordhavn Optics",
    "Orsa Cabling",
    "Tamarack Cooling",
    "Vesterlund Racks",
  ];
  const STATUSES = [
    "Delivered",
    "Approved",
    "Delivered",
    "Draft",
    "In transit",
  ];
  const CENTERS = ["CC-2210", "CC-4103", "CC-2210"];

  const rows = Array.from({ length: 120 }, (_, i) => ({
    id: `PO-${48211 - i}`,
    supplier: SUPPLIERS[i % 5 ? (i * 7 + Math.floor(i / 10)) % 10 : 0],
    status: STATUSES[(i * 7) % 5],
    ordered: new Date(Date.UTC(2026, 11, 15 - Math.floor(i * 2.6)))
      .toISOString()
      .slice(0, 10),
    amount: Math.round(1200 + ((i * 7919) % 480) ** 1.75),
    center: i % 7 === 2 ? null : CENTERS[i % 3],
  }));

  const day = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

  const headers = [
    { key: "id", value: "Order", width: "8rem" },
    { key: "supplier", value: "Supplier", width: "13rem" },
    { key: "status", value: "Status", width: "11rem" },
    {
      key: "ordered",
      value: "Ordered",
      width: "11rem",
      display: (value) => day.format(new Date(value)),
    },
    { key: "amount", value: "Amount, USD", width: "11rem", kind: "number" },
    { key: "center", value: "Cost center", width: "9rem" },
  ];

  let filters = [];
  let isProfiled = true;
</script>

<DataTable
  size="short"
  fixedLayout
  {headers}
  {rows}
  stickyHeader
  stickyHeaderMaxHeight="26rem"
  bind:filters
>
  <Toolbar size="sm">
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows placeholder="Find an order" />
      <Button
        kind="ghost"
        icon={ChartHistogram}
        iconDescription={isProfiled
          ? "Hide column profiles"
          : "Show column profiles"}
        tooltipAlignment="end"
        isSelected={isProfiled}
        on:click={() => {
          isProfiled = !isProfiled;
        }}
      />
    </ToolbarContent>
  </Toolbar>
  <TableFilters persistent={isProfiled} />
  <svelte:fragment slot="headerBelow" let:header>
    {#if isProfiled}
      <ColumnProfile {header} />
    {/if}
  </svelte:fragment>
</DataTable>
