<script lang="ts">
  import { datePresets, DateRangePicker } from "carbon-components-svelte";
  import type { DateRangePresetValue } from "carbon-components-svelte/DateRangePicker/date-presets.js";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  // A fixed day, so that the page looks the same tomorrow. "Last 30 days" is in
  // two years, the longest text.
  const today = new Date(2027, 0, 1);
  const onThatDay =
    (preset: DateRangePresetValue): DateRangePresetValue =>
    (context) =>
      preset({ ...context, today });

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
  ].map((preset) => ({ ...preset, value: onThatDay(preset.value) }));

  let value: { preset: string } | { from: string; to: string } | null = {
    preset: "last-30",
  };
  let compare = true;
</script>

<div style:padding="1rem" style:max-width="22rem">
  {#if params.has("closed")}
    <div style:display="grid" style:gap="1.5rem">
      <DateRangePicker labelText="Named" {presets} maxDate={today} {value} />
      <DateRangePicker
        labelText="Picked"
        helperText="Two days that stay"
        value={{ from: "2026-10-12", to: "2026-11-06" }}
      />
      <DateRangePicker labelText="Empty" />
      <DateRangePicker
        labelText="Invalid"
        {presets}
        maxDate={today}
        {value}
        invalid
        invalidText="Costs start on October 1"
      />
      <DateRangePicker
        labelText="Disabled"
        {presets}
        maxDate={today}
        {value}
        disabled
      />
      <DateRangePicker
        labelText="Small"
        size="sm"
        {presets}
        maxDate={today}
        {value}
      />
      <DateRangePicker
        labelText="Fluid"
        fluid
        {presets}
        maxDate={today}
        {value}
      />
    </div>
  {:else if params.has("plain")}
    <DateRangePicker
      labelText="Period"
      value={{ from: "2026-11-24", to: "2026-12-02" }}
    />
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
      maxDate={today}
      locale={params.get("locale") ?? "en"}
    />
    <pre data-testid="value" style:white-space="pre-wrap">{JSON.stringify({
        value,
        compare,
      })}</pre>
  {/if}
</div>
