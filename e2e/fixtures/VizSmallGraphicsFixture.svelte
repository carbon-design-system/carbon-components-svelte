<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    BulletChart,
    ComparisonBar,
    DeltaIndicator,
    DotStrip,
    HeatStrip,
    KpiCard,
    LiveSparkline,
    MicroDonut,
    MicroFunnel,
    MicroHistogram,
    RadialProgress,
    RangeIndicator,
    SegmentedProgress,
    ShareOfTotal,
    Sparkline,
    UptimeBar,
    WinLoss,
  } from "carbon-components-svelte/viz";

  const values = [4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13];
  const plans = [
    { id: "team", label: "Team", value: 450 },
    { id: "ent", label: "Enterprise", value: 380 },
    { id: "free", label: "Free", value: 170 },
  ];
  const stages = [
    { id: "visit", label: "Visitors", value: 10000 },
    { id: "signup", label: "Signup", value: 6000 },
    { id: "paid", label: "Paid", value: 900 },
  ];
  const ms = (value: number) => `${value} ms`;
</script>

<Stack gap={6} style="max-inline-size: 20rem">
  <Stack gap={3}>
    <DeltaIndicator
      value={0.4}
      format="percent"
      label="vs last week"
      data-testid="delta"
    />
    <DeltaIndicator value={-0.4} format="percent" size="sm" />
    <DeltaIndicator value={0} size="lg" />
    <ComparisonBar
      value={182}
      previous={240}
      positive="down"
      format={ms}
      showDelta
      label="Median latency"
      data-testid="comparison"
    />
  </Stack>

  <Stack gap={3}>
    <BulletChart
      value={270}
      target={300}
      max={400}
      bands={[150, 250]}
      label="Revenue"
      showValue
      data-testid="bullet"
    />
    <RangeIndicator
      min={-12}
      max={480}
      value={92}
      quartiles={[40, 88, 140]}
      showRange
      format={ms}
      label="Latency"
      data-testid="range"
    />
    <RangeIndicator min={0} max={100} value={140} label="Usage" />
    <DotStrip
      values={[0.2, 0.24, 0.3, 0.31, 1, 10]}
      domain={[0.1, 10]}
      scale="log"
      ticks={[0.1, 1, 10]}
      marker={5}
      highlightAbove={5}
      label="Cost per run"
      data-testid="dots"
    />
    <SegmentedProgress
      value={2.5}
      max={4}
      label="Rollout"
      showValue
      data-testid="segments"
    />
    <Stack orientation="horizontal" gap={5}>
      <RadialProgress
        value={86}
        arc="three-quarter"
        thresholds={{ warning: 80, error: 95 }}
        label="Disk usage"
      />
      <RadialProgress value={72} arc="half" label="Storage" />
    </Stack>
  </Stack>

  <Stack gap={3} data-testid="shares">
    {#each [1, 0.38, 0.05] as share (share)}
      <ShareOfTotal
        fullWidth
        value={share}
        total={1}
        label="Share of revenue"
      />
    {/each}
  </Stack>

  <Stack gap={3}>
    <Stack orientation="horizontal" gap={5}>
      <MicroDonut data={plans} size="lg" label="Plan mix" />
      <MicroFunnel {stages} label="Signup funnel" />
      <MicroFunnel {stages} variant="completion" />
    </Stack>
    <MicroHistogram {values} marker={9} label="Latency spread" />
    <HeatStrip values={[...values, null, 2]} label="Traffic by hour" />
    <WinLoss
      data={[1, 1, 1, -1, 0]}
      label="Last 5 experiments"
      showValue
      data-testid="record"
    />
    <WinLoss
      data={["Mon", "Tue", "Wed"].map((label, i) => ({ label, value: 1 - i }))}
      size="lg"
      selectable
      selected={0}
      label="Pick a day"
    />
    <UptimeBar
      data={(["none", "ok", "degraded", "down", "ok"] as const).map(
        (status, i) => ({ status, label: `Mar ${i + 1}` }),
      )}
      size="lg"
      selectable
      selected={3}
      showValue
      label="API"
      data-testid="uptime"
    />
    <LiveSparkline seed={values} label="Signups per minute" />
  </Stack>

  <KpiCard
    label="p95 latency"
    subtitle="API gateway"
    value={-262}
    format={ms}
    delta={0.19}
    deltaLabel="vs last week"
    positive="down"
    status="cautious"
    statusLabel="Over target"
    asOf="Updated at 9:41"
    asOfLabel=""
    data-testid="kpi"
  >
    <Sparkline slot="chart" {values} color="error" width={240} height={48} />
    <BulletChart
      slot="footer"
      value={262}
      target={250}
      max={400}
      size="sm"
      label="Against a 250 ms objective"
    />
  </KpiCard>
  <KpiCard label="Monthly revenue" error />
  <KpiCard label="Monthly revenue" delta={0.12} />
  <KpiCard label="Monthly revenue" loading />
  <KpiCard
    label="Open incidents"
    value={7}
    href="#incidents"
    data-testid="kpi-link"
  />
</Stack>
