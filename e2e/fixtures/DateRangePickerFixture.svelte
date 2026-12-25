<script lang="ts">
  import { datePresets, DateRangePicker } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const presets = [
    { id: "today", label: "Today", value: datePresets.today },
    { id: "last-7", label: "Last 7 days", value: datePresets.lastDays(7) },
    { id: "last-30", label: "Last 30 days", value: datePresets.lastDays(30) },
    { id: "month", label: "This month", value: datePresets.thisMonth },
    { id: "last-month", label: "Last month", value: datePresets.lastMonth },
    { id: "quarter", label: "This quarter", value: datePresets.thisQuarter },
    {
      id: "last-quarter",
      label: "Last quarter",
      value: datePresets.lastQuarter,
    },
  ];
  const maxDate = new Date();

  let value: { preset: string } | { from: string; to: string } | null = {
    preset: "last-30",
  };
  let compare = true;
</script>

<div style:padding="1rem" style:max-width="22rem">
  {#if params.has("closed")}
    <div style:display="grid" style:gap="1.5rem">
      <DateRangePicker labelText="Named" {presets} {maxDate} {value} />
      <DateRangePicker
        labelText="Picked"
        helperText="Two days that stay"
        value={{ from: "2026-10-12", to: "2026-11-06" }}
      />
      <DateRangePicker labelText="Empty" />
      <DateRangePicker
        labelText="Invalid"
        {presets}
        {maxDate}
        {value}
        invalid
        invalidText="Costs start on October 1"
      />
      <DateRangePicker
        labelText="Disabled"
        {presets}
        {maxDate}
        {value}
        disabled
      />
      <DateRangePicker
        labelText="Small"
        size="sm"
        {presets}
        {maxDate}
        {value}
      />
      <DateRangePicker labelText="Fluid" fluid {presets} {maxDate} {value} />
    </div>
  {:else if params.has("limit")}
    <DateRangePicker
      labelText="Period"
      value={{ from: "2026-11-24", to: "2026-12-02" }}
      maxRangeDays={31}
    />
  {:else}
    <DateRangePicker
      bind:value
      bind:compare
      comparable
      labelText="Period"
      {presets}
      {maxDate}
      locale={params.get("locale") ?? "en"}
    />
    <pre data-testid="value" style:white-space="pre-wrap">{JSON.stringify({
        value,
        compare,
      })}</pre>
  {/if}
</div>
