<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable, Stack } from "carbon-components-svelte";
  import {
    BarChart,
    ComparisonBar,
    FunnelBars,
    MicroFunnel,
    RadialProgress,
    RangeIndicator,
    RankBars,
    SegmentedProgress,
    ShareOfTotal,
    SpanWaterfall,
    StackedBar,
    TargetIndicator,
    VarianceIndicator,
  } from "carbon-components-svelte/viz";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("chart-bar-tokens");

  const queues = [
    { id: "letters", label: "Letters", value: 5015 },
    { id: "transfers", label: "Transfers", value: 3120 },
    { id: "cards", label: "Cards", value: 940, color: "error" as const },
  ];
  const steps = [
    { id: "read", label: "Read", value: 5015 },
    { id: "checked", label: "Checked", value: 4210 },
    { id: "sent", label: "Sent", value: 2380 },
  ];
  const spans = [
    {
      id: "batch",
      parent: null,
      name: "Night batch",
      start: 0,
      duration: 96,
      failed: false,
    },
    {
      id: "interest",
      parent: "batch",
      name: "Interest",
      start: 2,
      duration: 41,
      failed: false,
    },
    {
      id: "statements",
      parent: "batch",
      name: "Statements",
      start: 44,
      duration: 50,
      failed: true,
    },
  ];
</script>

<Stack gap={6} style="max-inline-size: 28rem">
  <h1 class="bx--visually-hidden">Night batch</h1>
  <StackedBar data={queues} labels="below" size="lg" label="Waiting" />
  <RankBars data={queues} size="lg" label="Waiting by queue" />
  <FunnelBars stages={steps} label="Letters by step" />
  <SpanWaterfall
    data={spans}
    id="id"
    parent="parent"
    start="start"
    duration="duration"
    label="name"
    failed="failed"
    title="Steps of the batch"
  />
  <ComparisonBar value={5015} previous={4820} size="lg" label="Letters" />
  <ShareOfTotal value={47} size="lg" label="Sent" />
  <div style="--ccs-selected-text: #ffffff; --ccs-selected-color: #12151c;">
    <DataTable
      headers={[
        { key: "name", value: "Queue" },
        { key: "sent", value: "Sent" },
      ]}
      rows={[
        { id: "under", name: "Letters", sent: 238 },
        { id: "over", name: "Cards", sent: 612 },
      ]}
      selectedRowIds={["under", "over"]}
    >
      <svelte:fragment slot="cell" let:cell let:row>
        {#if cell.key === "sent"}
          <TargetIndicator
            value={cell.value}
            target={500}
            max={800}
            positive="down"
            label={row.name}
            data-testid={row.id}
          />
          {#if row.id === "under"}
            <div data-testid="charts">
              <ShareOfTotal value={24} label="Share" />
              <StackedBar
                data={[{ id: "sent", label: "Sent", value: 24 }]}
                max={100}
                label="Stack"
              />
              <SegmentedProgress value={1} max={4} label="Steps" />
              <RangeIndicator
                value={24}
                quartiles={[20, 40, 60]}
                label="Range"
              />
              <VarianceIndicator value={24} max={100} label="Change" />
              <MicroFunnel stages={steps} variant="completion" label="Funnel" />
              <RadialProgress value={24} label="Done" />
            </div>
          {/if}
        {:else}
          {cell.value}
        {/if}
      </svelte:fragment>
    </DataTable>
  </div>
  <TargetIndicator value={2380} target={5015} size="lg" label="Letters sent" />
  <TargetIndicator value={0} target={940} size="lg" label="Cards sent" />
  <BarChart data={queues} x="label" y="value" height={160} title="Waiting" />
</Stack>

<style>
  :global(.chart-bar-tokens) {
    --ccs-font-heading: Georgia, serif;
    --ccs-chart-bar-radius: 0.25rem;
    --ccs-chart-bar-edge: 1px solid
      color-mix(in srgb, currentcolor 60%, #000000);
    --ccs-chart-bar-shadow: 0 0 0.5rem
      color-mix(in srgb, currentcolor 40%, transparent);
    --ccs-chart-bar-sheen: linear-gradient(
      rgb(255 255 255 / 0.4),
      rgb(255 255 255 / 0)
    );
  }
</style>
