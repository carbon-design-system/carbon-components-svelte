<script lang="ts">
  import MonthCalendar from "carbon-components-svelte/MonthCalendar/MonthCalendar.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<MonthCalendar>;

  export let items: Props["items"] = [
    { id: "dredge", start: "2027-03-08", end: "2027-03-19", text: "Dredging" },
    {
      id: "shift",
      start: "2027-03-17T16:00",
      end: "2027-03-18",
      text: "Night",
    },
    {
      id: "late",
      start: "2027-03-10T16:00",
      end: "2027-03-11T00:00",
      text: "Late",
    },
    { id: "pilots", start: "2027-03-11T14:00", text: "Pilots" },
  ];
  export let month = "2027-03";
  export let openDay: string | null = null;
  export let selectedId: Props["selectedId"] = null;
  export let today: Props["today"] = "2027-03-10";
  export let dayNote: Props["dayNote"] = undefined;
  export let firstDayOfWeek: number | undefined = undefined;
  export let onChange: (detail: { month: string }) => void = () => {};
  export let onSelect: (detail: {
    item: { id: string | number };
  }) => void = () => {};
</script>

<MonthCalendar
  {items}
  {today}
  {dayNote}
  {firstDayOfWeek}
  bind:month
  bind:openDay
  bind:selectedId
  on:change={({ detail }) => onChange(detail)}
  on:select={({ detail }) => onSelect(detail)}
/>
<output>{month} {openDay ?? "closed"} {selectedId}</output>
