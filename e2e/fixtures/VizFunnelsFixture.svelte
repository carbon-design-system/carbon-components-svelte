<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    FunnelBars,
    FunnelChart,
    FunnelCompare,
  } from "carbon-components-svelte/viz";

  const DAY = 86_400_000;
  const signup = [
    { id: "visit", label: "Visitors", value: 10000 },
    { id: "signup", label: "Signup", value: 6000 },
    {
      id: "active",
      label: "Activated within the first seven days",
      value: 3000,
    },
    { id: "paid", label: "Paid", value: 900 },
  ];
  const pipeline = [
    { id: "lead", label: "Lead", value: 1200 },
    { id: "demo", label: "Demo", value: 640, medianDurationMs: 4 * DAY },
    { id: "won", label: "Won", value: 96, medianDurationMs: 12.5 * DAY },
  ];
  const channels = [
    { id: "organic", label: "Organic", stages: signup },
    {
      id: "paid",
      label: "Paid search",
      color: 3,
      stages: [
        { id: "visit", label: "Visitors", value: 8000 },
        { id: "signup", label: "Signup", value: 3000 },
        { id: "trial", label: "Trial", value: 1500 },
        { id: "paid", label: "Paid", value: 640 },
      ],
    },
  ];
</script>

<Stack gap={6} style="max-inline-size: 40rem">
  <h1 class="bx--visually-hidden">Funnels</h1>
  <FunnelChart stages={signup} title="Signup funnel" />
  <FunnelBars
    stages={signup}
    rate="step"
    showDrop
    highlight="largest-drop"
    label="Drop per stage"
    data-testid="drop"
  />
  <FunnelBars
    stages={pipeline}
    align="center"
    showDrop
    showDuration
    scale="sqrt"
    size="sm"
    label="Sales pipeline"
  />
  <FunnelBars
    stages={signup}
    rate="none"
    selectable
    selected="signup"
    label="Pick a stage"
  />
  <FunnelBars loading label="Loading funnel" />
  <FunnelBars error label="Funnel that failed" />
  <FunnelBars stages={[]} label="No funnel" />

  <FunnelCompare
    funnels={channels}
    selectable
    selected={{ funnel: "organic", stage: "signup" }}
    label="Signup funnel by channel"
    data-testid="compare"
  />
  <FunnelCompare
    funnels={channels}
    scale="independent"
    size="sm"
    label="Signup funnel by channel, each on its own scale"
  />
  <FunnelCompare loading funnels={channels} label="Loading comparison" />
  <FunnelCompare error funnels={channels} label="Comparison that failed" />
</Stack>
