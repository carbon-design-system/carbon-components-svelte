<script>
  import {
    DataTable,
    Pagination,
    TableFilters,
  } from "carbon-components-svelte";
  import { BarChart } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const START = Date.UTC(2026, 6, 6);
  const SUPPLIERS = [
    "Lindqvist Power",
    "Meridian Freight",
    "Tamarack Cooling",
    "Halden Components",
    "Orsa Cabling",
  ];

  const format = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const day = (date) => format.format(new Date(date));
  const iso = (time) => new Date(time).toISOString().slice(0, 10);
  const money = (amount) => `$${amount.toLocaleString("en-US")}`;

  const rows = Array.from({ length: 160 }, (_, i) => ({
    id: `PO-${48210 - i}`,
    supplier: SUPPLIERS[(i * 3) % SUPPLIERS.length],
    ordered: iso(START + ((i * 37) % 168) * DAY),
    amount: 1200 + ((i * 7919) % 38_000),
  }));

  /** The first and the last day of each week, and what was ordered in it. */
  const weeks = Array.from({ length: 24 }, (_, week) => {
    const from = iso(START + week * 7 * DAY);
    const to = iso(START + (week * 7 + 6) * DAY);
    return {
      from,
      to,
      amount: rows
        .filter((row) => row.ordered >= from && row.ordered <= to)
        .reduce((sum, row) => sum + row.amount, 0),
    };
  });

  let page = 1;
  let displayedRowIds = [];
  /** @type {import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter[]} */
  let filters = [
    { key: "ordered", op: "between", values: ["2026-09-07", "2026-10-18"] },
  ];

  // The filter is the only place that holds the range, so its tag clears the
  // chart too.
  $: ordered = filters.find((filter) => filter.key === "ordered");
  $: range = ordered
    ? [
        weeks.findIndex((week) => week.from === ordered.values[0]),
        weeks.findIndex((week) => week.to === ordered.values[1]),
      ]
    : null;

  function pick(range) {
    const others = filters.filter((filter) => filter.key !== "ordered");
    filters = range
      ? [
          ...others,
          {
            key: "ordered",
            op: "between",
            values: [weeks[range[0]].from, weeks[range[1]].to],
          },
        ]
      : others;
    page = 1;
  }
</script>

<BarChart
  data={weeks}
  x="from"
  y="amount"
  title="Amount by week"
  xFormat={day}
  xLabelFormat={(week) => `Week of ${day(week)}`}
  yFormat={{ style: "currency", currency: "USD", notation: "compact" }}
  legend={false}
  height={160}
  brushable={{ startLabel: "First week", endLabel: "Last week" }}
  brush={range}
  on:brush={({ detail }) => pick(detail.range)}
/>

<DataTable
  sortable
  size="short"
  pageSize={8}
  {page}
  headers={[
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "ordered", value: "Ordered", display: day },
    { key: "amount", value: "Amount", columnAlign: "end", display: money },
  ]}
  {rows}
  bind:filters
  bind:displayedRowIds
  on:filter={() => (page = 1)}
>
  <TableFilters />
</DataTable>
<Pagination
  size="sm"
  totalItems={displayedRowIds.length}
  bind:page
  pageSize={8}
  pageSizeInputDisabled
/>
