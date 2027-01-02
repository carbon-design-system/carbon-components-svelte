<script lang="ts">
  import {
    DateCalendar,
    Dropdown,
    setLocaleContext,
    Stack,
    Timeline,
    TimeRangePicker,
  } from "carbon-components-svelte";
  import { writable } from "svelte/store";

  const settings = writable({ locale: "en", timeZone: "Europe/Zurich" });
  setLocaleContext(settings);

  const languages = [
    { id: "en", text: "English" },
    { id: "de-CH", text: "Deutsch (Schweiz)" },
    { id: "fr-CH", text: "Français (Suisse)" },
    { id: "ja", text: "日本語" },
  ];

  const now = new Date("2026-11-06T15:40:00Z");
  const events = [
    { id: 1, titleText: "billing-db", time: "2026-11-06T14:05:00Z" },
    { id: 2, titleText: "worker-fra-02", time: "2026-11-05T22:30:00Z" },
  ];
</script>

<Stack gap={7}>
  <Dropdown
    labelText="Language"
    items={languages}
    selectedId={$settings.locale}
    on:select={({ detail }) => {
      $settings = { ...$settings, locale: detail.selectedId };
    }}
  />
  <div>
    <TimeRangePicker
      labelText="Time range"
      value={{ from: "2026-11-02T08:00:00Z", to: "2026-11-06T15:40:00Z" }}
      {now}
    />
  </div>
  <DateCalendar value={now} today={now} />
  <Timeline items={events} {now} />
</Stack>
