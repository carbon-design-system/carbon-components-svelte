<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    SpanWaterfall,
    StackedBar,
    UptimeBar,
    WinLoss,
  } from "carbon-components-svelte/viz";

  const days = Array.from({ length: 30 }, (_, index) => ({
    label: `Nov ${index + 1}`,
    status: index === 11 ? ("down" as const) : ("ok" as const),
  }));
  const spans = [
    { id: "a", label: "GET /orders", parent: null, start: 0, end: 240 },
    { id: "b", label: "Read orders", parent: "a", start: 20, end: 180 },
    { id: "c", label: "Render", parent: "a", start: 180, end: 236 },
  ];

  let picked = "Nothing picked";
</script>

<Stack gap={9} style="max-inline-size: 18rem; padding: 3rem 1rem">
  <output data-testid="picked">{picked}</output>
  <UptimeBar
    selectable
    label="Scanner"
    data={days}
    data-testid="uptime"
    on:select={({ detail }) => (picked = detail.period.label ?? "")}
  />
  <WinLoss
    selectable
    label="Trucks"
    data={[1, 1, -1, 1, 1, 1, -1, 1]}
    data-testid="winloss"
    on:select={({ detail }) => (picked = `Truck ${detail.index + 1}`)}
  />
  <StackedBar
    selectable
    label="Storage"
    data={[
      { id: "img", label: "Images", value: 60 },
      { id: "doc", label: "Documents", value: 30 },
      { id: "log", label: "Logs", value: 10 },
    ]}
    data-testid="stacked"
    on:select={({ detail }) => (picked = detail.item.label)}
  />
  <SpanWaterfall
    selectable
    id="id"
    parent="parent"
    start="start"
    end="end"
    label="label"
    data={spans}
    data-testid="spans"
  />
</Stack>
