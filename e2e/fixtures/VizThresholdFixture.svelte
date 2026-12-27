<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { ThresholdSlider } from "carbon-components-svelte/viz";

  const counts = [
    1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 2, 1, 1, 0, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1,
    3, 2, 2, 1, 2, 2, 3, 2, 2, 3, 2, 3, 3, 4, 4, 5, 6, 8, 9, 12, 15, 18, 22, 27,
    31,
  ];
  const sure = counts.map((count, i) => ({ x0: 50 + i, x1: 51 + i, count }));
  const amounts = [1, 10, 100, 1000, 5000, 10000, 100000].map((x0, i, all) => ({
    x0,
    x1: all[i + 1] ?? 1000000,
    count: [4, 60, 420, 610, 90, 30, 6][i],
  }));
  const mistakes = [
    { x: 74.5, text: "Pankki Aura" },
    { x: 91, text: "Inntal Bank, only for loans" },
    { x: 97, text: "Savska Banka" },
  ];
  const percent = (value: number) => (value === 100 ? "Never" : `${value}%`);

  let limit = 96;
  let events = "";
</script>

<Stack gap={6} style="padding: 1rem; max-inline-size: 30rem">
  <ThresholdSlider
    labelText="BIC replaced"
    bins={sure}
    marks={mistakes}
    ticks={[50, 75, 100]}
    format={percent}
    from={90}
    bind:value={limit}
    data-testid="sure"
    on:input={({ detail }) => (events += `input ${detail} `)}
    on:change={({ detail }) => (events += `change ${detail} `)}
  />
  <ThresholdSlider
    labelText="Sent at once up to"
    side="below"
    bins={amounts}
    ticks={[1, 1000, 1000000]}
    format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
    locale="en"
    scale="log"
    value={5000}
  />
  <ThresholdSlider
    labelText="IBAN"
    size="sm"
    bins={sure}
    marks={mistakes}
    format={percent}
    value={90}
    readonly
  />
  <ThresholdSlider
    labelText="Letters replaced"
    size="sm"
    bins={sure}
    marks={mistakes}
    format={percent}
    value={90}
    disabled
  />
</Stack>
<output data-testid="events">{events}</output>
