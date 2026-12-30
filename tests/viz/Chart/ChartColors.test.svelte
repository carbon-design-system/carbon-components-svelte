<script lang="ts">
  import ChartColors from "carbon-components-svelte/viz/Chart/ChartColors.svelte";
  import DonutChart from "carbon-components-svelte/viz/DonutChart/DonutChart.svelte";
  import LineChart from "carbon-components-svelte/viz/LineChart/LineChart.svelte";
  import MicroDonut from "carbon-components-svelte/viz/MicroDonut/MicroDonut.svelte";
  import StackedBar from "carbon-components-svelte/viz/StackedBar/StackedBar.svelte";
  import type { ComponentProps } from "svelte";

  export let options: ComponentProps<ChartColors> = {
    names: ["Desktop", "Mobile", "Tablet"],
  };
  export let own: ComponentProps<LineChart>["colors"] = undefined;

  const parts = [
    { id: "t", label: "Tablet", value: 11 },
    { id: "m", label: "Mobile", value: 31 },
  ];
</script>

<ChartColors {...options}>
  <LineChart
    data={["Tablet", "Mobile"].flatMap((device) =>
      [1, 2].map((day) => ({ day, device, sessions: day })),
    )}
    x="day"
    y="sessions"
    series="device"
    width={300}
    title="Lines"
    colors={own}
    data-testid="line"
  />
  <DonutChart
    data={parts}
    category="label"
    value="value"
    sort="none"
    data-testid="donut"
  />
  <StackedBar data={parts} data-testid="bar" />
  <MicroDonut data={parts} data-testid="micro" />
</ChartColors>
