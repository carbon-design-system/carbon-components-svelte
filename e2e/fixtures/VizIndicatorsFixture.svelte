<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import {
    ShareOfTotal,
    Sparkline,
    TargetIndicator,
    VarianceIndicator,
  } from "carbon-components-svelte/viz";

  const values = [4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13];
</script>

<Stack gap={6} style="max-inline-size: 20rem">
  <Stack gap={3} data-testid="sparkline">
    <Sparkline {values} label="Requests" endPoint />
    <Sparkline {values} label="Requests, filled" fill />
    <Sparkline {values} label="Requests, projected" forecastFrom={8} />
    <Sparkline {values} label="Errors" kind="bar" color="error" />
    <Sparkline
      {values}
      label="Requests, stretched"
      endPoint
      data-testid="stretched"
      style="inline-size: 100%"
    />
  </Stack>

  <Stack gap={3} data-testid="share">
    <ShareOfTotal value={380} total={1000} label="Enterprise" />
    <ShareOfTotal value={0} total={1000} suffix="" size="sm" />
    <ShareOfTotal value={92} total={100} size="lg" color={3} />
  </Stack>

  <Stack gap={3} data-testid="target">
    <TargetIndicator value={91} target={100} expected={78} showValue />
    <TargetIndicator value={52} target={100} expected={78} showValue />
    <TargetIndicator value={118} target={100} expected={90} showValue />
    <TargetIndicator
      value={62}
      target={100}
      max={140}
      positive="down"
      showValue
      data-testid="under-limit"
    />
    <TargetIndicator
      value={127}
      target={100}
      max={140}
      positive="down"
      showValue
      data-testid="over-limit"
    />
  </Stack>

  <Stack gap={3} data-testid="variance">
    <VarianceIndicator value={18000} max={30000} data-testid="good" />
    <VarianceIndicator value={-12000} max={30000} />
    <VarianceIndicator value={18000} max={30000} color="interactive" />
    <VarianceIndicator value={-12000} max={30000} color="interactive" />
    <VarianceIndicator value={0} max={30000} />
  </Stack>
</Stack>
