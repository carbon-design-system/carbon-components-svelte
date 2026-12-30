<script lang="ts">
  import ChartReadout from "carbon-components-svelte/viz/Chart/ChartReadout.svelte";
  import LineChart from "carbon-components-svelte/viz/LineChart/LineChart.svelte";
  import SmallMultiples from "carbon-components-svelte/viz/SmallMultiples/SmallMultiples.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { region: string; day: number | string; load: number | null };

  export let data: Row[] = [
    { region: "Dublin", day: 0, load: 32 },
    { region: "Dublin", day: 1, load: 38 },
    { region: "Paris", day: 0, load: 61 },
    { region: "Paris", day: 1, load: null },
    { region: "Paris", day: 2, load: 96 },
    { region: "Paris", day: 3, load: null },
  ];
  export let options: Partial<ComponentProps<SmallMultiples<Row>>> = {};
  export let chart: Partial<ComponentProps<LineChart<Row>>> = {};
  export let ondomains: (domains: unknown) => void = () => {};
</script>

<SmallMultiples
  {data}
  facet="region"
  x="day"
  y="load"
  title="Load"
  {...options}
  let:facet
  let:rows
  let:yDomain
  let:xDomain
  let:syncId
>
  {@const _ = ondomains({ x: xDomain, y: yDomain })}
  <LineChart
    data={rows}
    x="day"
    y="load"
    title={facet}
    {yDomain}
    {xDomain}
    {syncId}
    width={200}
    height={120}
    legend={false}
    {...chart}
  >
    <ChartReadout slot="actions" data-testid={facet} />
  </LineChart>
  <output slot="actions" let:x data-testid="at">{JSON.stringify(x)}</output>
</SmallMultiples>
