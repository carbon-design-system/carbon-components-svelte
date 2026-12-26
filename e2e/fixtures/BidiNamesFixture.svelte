<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    DataTable,
    DescriptionList,
    DescriptionListItem,
    IconIndicator,
    Meter,
    ShapeIndicator,
    Tab,
    Tabs,
  } from "carbon-components-svelte";
  import {
    DonutChart,
    FunnelBars,
    FunnelCompare,
    LineChart,
    RankBars,
    StackedBar,
    WaffleChart,
  } from "carbon-components-svelte/viz";

  const names = [
    "Harbor Freight Inc.",
    "3 Rivers (Ohio)",
    "Kraftverkehr Vogelsbrück GmbH & Co. KG",
  ];
  const parts = names.map((label, i) => ({
    id: label,
    label,
    value: 90 - i * 30,
  }));
  const months = [1, 2, 3].flatMap((month) =>
    names.map((name, i) => ({ name, month, orders: month + i * 2 })),
  );
</script>

<div dir="rtl" lang="ar" style:width="420px">
  <DataTable
    headers={[
      { key: "name", value: "العميل" },
      { key: "orders", value: "الطلبات", kind: "number" },
    ]}
    rows={names.map((name, id) => ({ id, name, orders: 9 - id }))}
  />
  <RankBars label="العملاء" data={parts} />
  <StackedBar label="الحصص" labels="below" data={parts} />
  <WaffleChart label="الحصص" data={parts} />
  <FunnelBars label="المراحل" stages={parts} />
  <FunnelCompare
    label="المراحل"
    funnels={[
      { id: "a", label: "Trial (2026)", stages: parts },
      { id: "b", label: "Demo", stages: parts },
    ]}
  />
  <DonutChart title="الحصص" data={parts} value="value" category="label" />
  <LineChart title="الطلبات" data={months} x="month" y="orders" series="name" />
</div>

<div data-testid="text-props" dir="rtl" lang="ar" style:width="240px">
  <IconIndicator
    kind="in-progress"
    label="1 of 2 signatures, the client signs last"
  />
  <ShapeIndicator
    kind="stable"
    label="2 of 3 checks passed, the last one runs nightly"
  />
  <Meter
    labelText="2026 contract"
    value={92}
    valueText="229,460 of 250,000 EUR"
    helperText="90 days left to use the rest of the contract"
  />
  <DescriptionList>
    <DescriptionListItem term="1 of 4: too soft">
      84 N, limit 90 N, measured on the second sample
    </DescriptionListItem>
  </DescriptionList>
  <DescriptionList layout="summary">
    <DescriptionListItem term="2 nights">
      84 EUR a night, with breakfast
    </DescriptionListItem>
  </DescriptionList>
  <Tabs type="container">
    <Tab label="1. Details" secondaryLabel="3 of 5 done" />
  </Tabs>
</div>
