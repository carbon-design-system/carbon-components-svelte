<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    BulletChart,
    ComparisonBar,
    DeltaIndicator,
    DotStrip,
    FunnelCompare,
    HeatStrip,
    KpiCard,
    LiveSparkline,
    MicroDonut,
    MicroFunnel,
    MicroHistogram,
    RadialProgress,
    RangeIndicator,
    RankBars,
    SegmentedProgress,
    ShareOfTotal,
    Sparkline,
    TargetIndicator,
    UptimeBar,
    VarianceIndicator,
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
  const view = new URLSearchParams(location.search).get("view");
  const days = Array.from({ length: 30 }, (_, i) => ({
    status: i === 12 ? ("down" as const) : ("ok" as const),
  }));
  const suppliers = [
    { id: "a", label: "Northwind Trading Company", value: 48200 },
    { id: "b", label: "Contoso Pharmaceuticals", value: 31900 },
    { id: "c", label: "Fabrikam", value: 12400 },
  ];
</script>

{#if view === "narrow"}
  <Stack gap={5} style="inline-size: 160px">
    <KpiCard
      label="Sales"
      value={183}
      delta={0.061}
      deltaLabel="more than in the same month last year"
      data-testid="narrow-kpi"
    />
    <DeltaIndicator
      value={12}
      label="more than in the same month last year"
      data-testid="narrow-delta"
    />
    <ShareOfTotal
      value={38}
      suffix="of all orders from last month"
      data-testid="narrow-share"
    />
    <ComparisonBar
      value={1200}
      previous={980}
      valueLabel="December, so far"
      previousLabel="Same days of November"
      data-testid="narrow-comparison"
    />
    <SegmentedProgress
      value={9}
      max={24}
      showValue
      data-testid="narrow-segments"
    />
    <UptimeBar data={days} showValue data-testid="narrow-uptime" />
  </Stack>
  <Stack gap={5} style="inline-size: 288px; margin-block-start: 2rem">
    <RankBars data={suppliers} label="Suppliers" data-testid="narrow-rank" />
    <FunnelCompare
      funnels={[
        { id: "ads", label: "From ads", stages },
        { id: "mail", label: "From mail", stages },
      ]}
      label="Signups"
      data-testid="narrow-funnels"
    />
  </Stack>
{:else if view === "column"}
  <Stack gap={3} style="inline-size: 240px">
    {#each [953, 1245, -999900] as value (value)}
      <VarianceIndicator {value} max={1300} />
      <BulletChart value={Math.abs(value)} max={1300} showValue />
      <TargetIndicator
        {value}
        target={1300}
        max={1300}
        showValue
        numberWidth="8rem"
      />
    {/each}
  </Stack>
{:else}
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
      <MicroHistogram {values} marker={[4, 9]} label="Latency filter" />
      <HeatStrip values={[...values, null, 2]} label="Traffic by hour" />
      <WinLoss
        data={[1, 1, 1, -1, 0]}
        label="Last 5 experiments"
        showValue
        data-testid="record"
      />
      <WinLoss
        data={["Mon", "Tue", "Wed"].map((label, i) => ({
          label,
          value: 1 - i,
        }))}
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
{/if}
