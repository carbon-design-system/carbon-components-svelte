<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    RankBars,
    StackedBar,
    WaffleChart,
  } from "carbon-components-svelte/viz";

  const SIZES = ["sm", "md", "lg"] as const;
  const stops = [
    { id: "press", label: "Press 4", value: 14, marker: 6, color: "error" },
    { id: "welder", label: "Welder 2", value: 9, marker: 15 },
    { id: "oven", label: "Oven", value: 5, marker: 4 },
    { id: "packer", label: "Packer", value: 2, marker: 0 },
  ];
  const devices = [
    { id: "desktop", label: "Desktop", value: 5200 },
    { id: "mobile", label: "Mobile", value: 3100 },
    { id: "tablet", label: "Tablet", value: 1100 },
    { id: "tv", label: "TV", value: 400 },
    { id: "watch", label: "Watch", value: 200 },
  ];
  const disk = [
    { id: "used", label: "Used", value: 318 },
    { id: "expected", label: "Expected by Friday", value: 74, color: 3 },
  ];
  const services = [
    { id: "a", label: "accounts-db-europe-west-primary-replica", value: 8200 },
    { id: "b", label: "search", value: 6100, href: "#search" },
    { id: "c", label: "billing", value: 1900, color: "error" as const },
    { id: "d", label: "exports", value: 700 },
  ];
</script>

<Stack gap={6} style="max-inline-size: 22rem">
  <h1 class="bx--visually-hidden">Shares and ranks</h1>
  <StackedBar data={devices} labels="below" label="Sessions by device" />
  <StackedBar
    data={disk}
    max={512}
    restLabel="Free"
    labels="below"
    valueType="value"
    size="lg"
    format={{ style: "unit", unit: "gigabyte" }}
    label="Disk of db-fra-02"
    data-testid="disk"
  />
  <StackedBar
    data={devices}
    labels="below"
    highlight={["mobile"]}
    label="Sessions on phones"
  />
  <StackedBar
    data={devices}
    labels="below"
    selectable
    selected="mobile"
    label="Pick a device"
  />
  <StackedBar loading labels="below" label="Loading shares" />
  <StackedBar error label="Shares that failed" />
  <StackedBar data={[]} label="No shares" />

  <RankBars
    data={services}
    top={3}
    other
    label="Queries by service"
    data-testid="ranks"
  />
  <RankBars
    data={services}
    hideRank
    size="sm"
    selectable
    selected="b"
    label="Pick a service"
  />
  <RankBars
    data={services}
    highlight={["b"]}
    label="Queries, search against the rest"
  />
  {#each SIZES as size (size)}
    <RankBars
      data={stops}
      {size}
      selectable
      selected="oven"
      markerText="Usual day"
      label="Stops, {size}"
      data-testid="marked-{size}"
    />
  {/each}
  <RankBars loading top={3} label="Loading ranks" />
  <RankBars error label="Ranks that failed" />

  <WaffleChart data={devices} label="Sessions, one cell per percent" />
  <WaffleChart
    data={devices}
    highlight={["tablet", "watch"]}
    label="Sessions on small screens"
  />
  <WaffleChart data={devices} size="sm" selectable label="Pick a part" />
  <Stack orientation="horizontal" gap={5}>
    <WaffleChart loading size="sm" label="Loading cells" />
    <WaffleChart error size="sm" label="Cells that failed" />
  </Stack>
</Stack>
