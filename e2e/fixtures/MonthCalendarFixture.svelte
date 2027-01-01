<script lang="ts">
  import { Button, MonthCalendar } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(window.location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const notes: Record<string, string | { text: string; kind: "warning" }> = {
    "3/26": "Good Friday",
    "3/29": { text: "Storm", kind: "warning" },
  };
  const items: ComponentProps<MonthCalendar>["items"] = [
    {
      id: "crane",
      start: "2027-03-03",
      end: "2027-03-05",
      text: "Crane 2 out of service",
      color: "red",
    },
    {
      id: "dredge",
      start: "2027-03-08",
      end: "2027-03-19",
      text: "Dredging at berth 4",
      color: "blue",
    },
    {
      id: "hanna",
      start: "2027-03-15",
      end: "2027-03-26",
      text: "Hanna Lindqvist away",
    },
    {
      id: "omar",
      start: "2027-03-22",
      end: "2027-04-02",
      text: "Omar Haddad away",
    },
    {
      id: "audit",
      start: "2027-03-16",
      end: "2027-03-17",
      text: "Audit, dangerous goods",
      color: "teal",
    },
    {
      id: "pilots",
      start: "2027-03-11T14:00",
      end: "2027-03-11T15:30",
      text: "Meeting with the pilots",
      color: "green",
    },
    {
      id: "night",
      start: "2027-03-17T22:00",
      end: "2027-03-18T06:00",
      text: "Night shift on the quay",
      color: "purple",
    },
    {
      id: "drill",
      start: "2027-03-17T13:00",
      text: "Fire drill",
      color: "red",
    },
  ];
  let openDay = params.get("open");
  let selectedId: string | number | null = null;
</script>

<MonthCalendar
  month="2027-03"
  today="2027-03-10"
  {items}
  dayNote={(date) => notes[`${date.getMonth() + 1}/${date.getDate()}`]}
  bind:openDay
  bind:selectedId
>
  <Button slot="actions" size="field" kind="ghost">Add</Button>
</MonthCalendar>
<output data-testid="state">{openDay} {selectedId}</output>
