<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    BadgeIndicator,
    Checkbox,
    ContentSwitcher,
    DataTable,
    DateCalendar,
    InlineNotification,
    Meter,
    MultiSelect,
    ProgressBar,
    ProgressIndicator,
    ProgressStep,
    RadioButton,
    RadioButtonGroup,
    Slider,
    Stack,
    Swatch,
    Switch,
    Tag,
    Toggle,
    UserAvatar,
  } from "carbon-components-svelte";
  import {
    BulletChart,
    HeatCell,
    HeatLegend,
    SegmentedProgress,
    StackedBar,
    TargetIndicator,
    UptimeBar,
    VarianceIndicator,
    WinLoss,
  } from "carbon-components-svelte/viz";

  const headers = [
    { key: "pump", value: "Pump" },
    { key: "site", value: "Site" },
  ] as const;
  const rows = [
    { id: "p1", pump: "P-101", site: "Hamburg" },
    { id: "p2", pump: "P-102", site: "Leipzig" },
    { id: "p3", pump: "P-207", site: "Dresden" },
  ];
  const statuses = [
    "ok",
    "ok",
    "degraded",
    "ok",
    "down",
    "none",
    "ok",
  ] as const;
  const periods = statuses.map((status, i) => ({
    status,
    label: `Jan ${i + 1}`,
  }));
  const loadHeaders = [
    { key: "pump", value: "Pump" },
    { key: "mon", value: "Mon" },
    { key: "tue", value: "Tue" },
    { key: "wed", value: "Wed" },
  ] as const;
  const loads = [
    { id: "p1", pump: "P-101", mon: 12, tue: 35, wed: 58 },
    { id: "p2", pump: "P-102", mon: 71, tue: 94, wed: 22 },
  ];
  const edges = [20, 40, 60, 80];
  const steps = ["0", "20", "40", "60", "80"];
</script>

<main
  style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 2rem; padding: 1rem;"
>
  <Stack gap={5}>
    <div>
      <Checkbox labelText="Valves open" checked />
      <Checkbox labelText="Filters" indeterminate />
      <Checkbox labelText="Seals replaced" />
    </div>
    <RadioButtonGroup legendText="Result" selected="pass">
      <RadioButton labelText="Pass" value="pass" />
      <RadioButton labelText="Fail" value="fail" />
    </RadioButtonGroup>
    <div style="display: flex; gap: 2rem;">
      <Toggle labelText="Alarm" toggled />
      <Toggle labelText="Remote" />
    </div>
    <Slider labelText="Pressure" value={60} />
    <DataTable
      batchSelection
      selectedRowIds={["p1", "p3"]}
      size="short"
      {headers}
      {rows}
    />
    <ContentSwitcher selectedIndex={1}>
      <Switch text="Day" />
      <Switch text="Week" />
      <Switch text="Month" />
    </ContentSwitcher>
    <MultiSelect
      labelText="Sites"
      label="Choose sites"
      selectedIds={["a", "b"]}
      items={[
        { id: "a", text: "Hamburg" },
        { id: "b", text: "Leipzig" },
      ]}
    />
    <DateCalendar value={new Date(2027, 0, 14)} />
  </Stack>
  <Stack gap={5}>
    <ProgressBar labelText="Inspection" value={65} />
    <Meter
      labelText="Tank 2"
      value={82}
      thresholds={{ warning: 70, error: 90 }}
    />
    <ProgressIndicator currentIndex={1} spaceEqually>
      <ProgressStep label="Planned" complete />
      <ProgressStep label="On site" />
      <ProgressStep label="Signed" />
    </ProgressIndicator>
    <div style="display: flex; gap: 1rem; align-items: center;">
      <Tag type="high-contrast">Overdue</Tag>
      <UserAvatar name="Mei Tanaka" status="online" />
      <Swatch color="teal" />
      <span style="position: relative; inline-size: 2rem; block-size: 2rem;">
        <BadgeIndicator count={4} />
      </span>
    </div>
    <InlineNotification
      hideCloseButton
      kind="warning"
      title="Pump P-207"
      subtitle="Check the seal within 14 days."
    />
    <InlineNotification
      hideCloseButton
      lowContrast
      kind="warning"
      title="Pump P-101"
      subtitle="Check the seal within 30 days."
    />
    <BulletChart
      value={270}
      target={300}
      max={400}
      bands={[150, 250]}
      label="Flow"
      showValue
    />
    <TargetIndicator
      value={72}
      target={80}
      max={100}
      label="Uptime goal"
      showValue
    />
    <SegmentedProgress value={3} label="Steps done" showValue />
    <UptimeBar label="P-101" data={periods} />
    <WinLoss showValue label="Checks" data={[1, 1, -1, 1, 0, -1, 1]} />
    <VarianceIndicator value={-12} max={20} label="Against plan" />
    <StackedBar
      label="Hours"
      labels="below"
      data={[
        { id: "running", label: "Running", value: 70 },
        { id: "idle", label: "Idle", value: 20 },
        { id: "down", label: "Down", value: 10 },
      ]}
    />
    <DataTable size="short" headers={loadHeaders} rows={loads}>
      <svelte:fragment slot="cell" let:cell>
        {#if typeof cell.value === "number"}
          <HeatCell value={cell.value} {edges} />
        {:else}
          {cell.value}
        {/if}
      </svelte:fragment>
    </DataTable>
    <HeatLegend labelText="Load" {steps} />
  </Stack>
</main>
