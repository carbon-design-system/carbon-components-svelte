<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Pagination from "carbon-components-svelte/Pagination/Pagination.svelte";
  import { BarChart, LineChart } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const START = Date.UTC(2026, 3, 6);
  const SUPPLIERS = [
    "Norvik Fasteners",
    "Halden Bearings",
    "Costa Packaging",
    "Tamura Sensors",
    "Okafor Castings",
  ];
  const day = (time: number) =>
    new Date(time).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const money = (value: number) => `$${value.toLocaleString("en-US")}`;

  const orders = Array.from({ length: 182 }, (_, i) => {
    const ordered = START + ((i * 37) % 182) * DAY;
    return {
      id: `PO-${48_000 + i}`,
      supplier: SUPPLIERS[(i * 3) % SUPPLIERS.length],
      ordered,
      amount: 1200 + ((i * 7919) % 58_000),
    };
  });
  const weekOf = (time: number) => Math.floor((time - START) / DAY / 7);
  const weeks = Array.from({ length: 26 }, (_, week) => ({
    week: new Date(START + week * 7 * DAY),
    amount: orders
      .filter(({ ordered }) => weekOf(ordered) === week)
      .reduce((sum, { amount }) => sum + amount, 0),
  }));

  const params = new URLSearchParams(location.search);
  let range: [number | Date, number | Date] | null = params.has("range")
    ? [8, 13]
    : null;
  let page = 1;
  let events = 0;

  $: [first, last] = range ? range.map(Number) : [0, weeks.length - 1];
  $: rows = orders.filter(({ ordered }) => {
    const week = weekOf(ordered);
    return week >= first && week <= last;
  });
  $: total = rows.reduce((sum, { amount }) => sum + amount, 0);
  $: readout = `${day(START + first * 7 * DAY)} to ${day(START + (last * 7 + 6) * DAY)}: ${rows.length} orders, ${money(total)}`;
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Orders</h1>
  <BarChart
    data-testid="orders"
    data={weeks}
    x="week"
    y="amount"
    title="Amount by week"
    subtitle={readout}
    yFormat={{ style: "currency", currency: "USD", notation: "compact" }}
    xFormat={(week) => day(Number(week))}
    xLabelFormat={(week) => `Week of ${day(Number(week))}`}
    legend={false}
    height={180}
    brushable={{ startLabel: "First week", endLabel: "Last week" }}
    bind:brush={range}
    on:brush={() => {
      events += 1;
      page = 1;
    }}
  />
  <DataTable
    size="short"
    sortable
    {page}
    pageSize={5}
    headers={[
      { key: "id", value: "Order" },
      { key: "supplier", value: "Supplier" },
      { key: "ordered", value: "Ordered", display: day },
      { key: "amount", value: "Amount", columnAlign: "end", display: money },
    ]}
    {rows}
  />
  <Pagination
    size="sm"
    totalItems={rows.length}
    bind:page
    pageSize={5}
    pageSizeInputDisabled
  />
  <output data-testid="range">{range ? range.join(" ") : "none"}</output>
  <output data-testid="events">{events}</output>

  <LineChart
    data-testid="line"
    data={weeks}
    x="week"
    y="amount"
    title="On a time axis"
    legend={false}
    height={180}
    brushable
  />
  <BarChart
    data-testid="suppliers"
    data={SUPPLIERS.flatMap((supplier, i) => [
      { supplier, kind: "Parts", orders: 20 + i * 6 },
      { supplier, kind: "Services", orders: 34 - i * 5 },
    ])}
    x="supplier"
    y="orders"
    series="kind"
    title="Down the page"
    orientation="horizontal"
    height={240}
    brushable
    brush={[1, 2]}
  />
</main>
