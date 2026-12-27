<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { ActivityLanes } from "carbon-components-svelte/viz";
  import AiAgent from "carbon-icons-svelte/lib/AiAgent.svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const view = params.get("view");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const at = (time: string) => Date.parse(`2026-12-27T${time}Z`);
  const now = at("18:46:20");
  const lanes: ComponentProps<ActivityLanes>["lanes"] = [
    { id: "ines", name: "Ines Albrecht", color: "purple" },
    { id: "farid", name: "Farid Rahimi", color: "teal" },
    { id: "agent", name: "Agent", icon: AiAgent },
  ];
  const events: ComponentProps<ActivityLanes>["events"] = [
    {
      id: "places",
      lane: "agent",
      start: at("18:42:05"),
      text: "5 places",
      state: "proposed",
    },
    {
      id: "piotr",
      lane: "ines",
      start: at("18:43:04"),
      text: "Mon 06:00 Piotr",
      label: "Mon 06:00 to Piotr",
    },
    {
      id: "nils",
      lane: "farid",
      start: at("18:44:08"),
      text: "Thu 22:00 Nils",
      label: "Thu 22:00 to Nils",
    },
    {
      id: "emil",
      lane: "agent",
      start: at("18:44:14"),
      text: "Thu 06:00 Emil",
      state: "removed",
      because: "nils",
    },
    {
      id: "wednesday",
      lane: "farid",
      start: at("18:45:24"),
      text: "Wed 14:00",
      state: "open",
    },
    {
      id: "tuesday",
      lane: "ines",
      start: at("18:45:34"),
      text: "Tue 06:00",
      state: "open",
    },
  ];
  const busy: typeof events = [
    ...events.slice(0, 4),
    {
      id: "clara",
      lane: "farid",
      start: at("18:44:20"),
      text: "Fri 14:00 Clara",
      because: "piotr",
    },
    {
      id: "jonas",
      lane: "agent",
      start: at("18:43:02"),
      text: "Mon 14:00 Jonas",
      state: "removed",
      because: "piotr",
    },
    {
      id: "wed-nils",
      lane: "farid",
      start: at("18:45:30"),
      text: "Wed 14:00 Nils",
      marked: true,
    },
    {
      id: "wed-piotr",
      lane: "ines",
      start: at("18:45:34"),
      text: "Wed 14:00 Piotr",
      marked: true,
    },
  ];

  let selectedId: string | undefined;
</script>

{#if view === "states"}
  <Stack gap={7}>
    <ActivityLanes
      {lanes}
      events={busy}
      {now}
      utc
      locale="en-GB"
      labelText="At the same time"
    />
    <ActivityLanes
      {lanes}
      {events}
      {now}
      utc
      locale="en-GB"
      labelText="Before"
      selectedId="piotr"
    />
    <ActivityLanes {lanes} {now} utc locale="en-GB" labelText="Nothing yet" />
  </Stack>
{:else}
  <ActivityLanes
    {lanes}
    {events}
    {now}
    utc
    locale="en-GB"
    labelText="Changes to the plan"
    bind:selectedId
  />
{/if}
