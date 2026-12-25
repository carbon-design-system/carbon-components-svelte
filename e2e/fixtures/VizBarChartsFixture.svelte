<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { BarChart, ComboChart } from "carbon-components-svelte/viz";

  const PRODUCTS = ["Cloud", "Data", "Security"];
  const data = ["Q1", "Q2", "Q3", "Q4"].flatMap((quarter, i) =>
    PRODUCTS.map((product, p) => ({
      quarter,
      product,
      revenue: 24 + p * 9 + i * (6 - p) + ((i * 7 + p * 5) % 8),
    })),
  );
  const teams = [
    { team: "Customer success and renewals", tickets: 182 },
    { team: "Platform engineering", tickets: 141 },
    { team: "Billing", tickets: -36 },
    { team: "Identity", tickets: 64 },
  ];
  const services = [
    { service: "Checkout", errors: 12 },
    { service: "Search", errors: 340 },
    { service: "Billing", errors: 0 },
    { service: "Sign-in", errors: 4800 },
    { service: "Exports", errors: 95_000 },
  ];
  const finance = ["Q1", "Q2", "Q3", "Q4"].flatMap((quarter, i) => [
    { quarter, metric: "Revenue", value: 1200 + i * 220 },
    { quarter, metric: "Cost", value: 940 + i * 90 },
    { quarter, metric: "Margin", value: 0.22 + i * 0.05 },
  ]);
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Bar charts</h1>
  <BarChart
    {data}
    x="quarter"
    y="revenue"
    series="product"
    title="Revenue by quarter"
    subtitle="USD millions"
    labels="outside"
    toolbar
    height={240}
  />

  <BarChart
    {data}
    x="quarter"
    y="revenue"
    series="product"
    title="Total revenue"
    mode="stacked"
    labels="inside"
    height={240}
  />

  <BarChart
    {data}
    x="quarter"
    y="revenue"
    series="product"
    title="Revenue mix"
    mode="normalized"
    patterns="auto"
    height={240}
  />

  <BarChart
    data={teams}
    x="team"
    y="tickets"
    title="Change in open tickets"
    orientation="horizontal"
    labels="outside"
    highlight={["Platform engineering"]}
    height={200}
  />

  <BarChart
    data={services}
    x="service"
    y="errors"
    title="Errors by service"
    yScale="log"
    labels="outside"
    height={220}
  />

  <ComboChart
    data={finance}
    x="quarter"
    y="value"
    series="metric"
    bars={["Revenue", "Cost"]}
    lines={["Margin"]}
    secondary={["Margin"]}
    y2Format={{ style: "percent" }}
    y2Title="Margin"
    title="Revenue, cost, and margin"
    height={240}
  />

  <div data-testid="narrow" style="width: 15rem;">
    <BarChart
      data={teams}
      x="team"
      y="tickets"
      title="Narrow"
      orientation="horizontal"
      height={200}
    />
    <BarChart
      data={teams}
      x="team"
      y="tickets"
      title="Failed"
      error
      height={160}
    />
  </div>
</main>
