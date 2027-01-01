<script lang="ts">
  import { Button, MonthCalendar } from "carbon-components-svelte";
  import type { MonthCalendarItem } from "carbon-components-svelte/src/MonthCalendar/MonthCalendar.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  let items: MonthCalendarItem[] = [
    {
      id: "crane",
      start: "2027-03-03",
      end: "2027-03-05",
      text: "Crane 2 out of service",
      color: "red",
    },
    {
      id: "dredging",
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
      id: "wall",
      start: "2027-03-23",
      end: "2027-03-25",
      text: "Quay wall repair, berth 2",
      color: "blue",
    },
    {
      id: "test",
      start: "2027-03-08T09:00",
      text: "Load test, crane 2",
      color: "red",
    },
    {
      id: "arrival",
      start: "2027-03-11T10:15",
      text: "Sigrun arrives, berth 1",
      color: "blue",
    },
    {
      id: "pilots",
      start: "2027-03-11T14:00",
      end: "2027-03-11T15:30",
      text: "Meeting with the pilots",
      color: "teal",
    },
    {
      id: "departure",
      start: "2027-03-12T16:40",
      text: "Sigrun leaves",
      color: "blue",
    },
    {
      id: "drill",
      start: "2027-03-17T13:00",
      text: "Fire drill",
      color: "red",
    },
    {
      id: "tug",
      start: "2027-03-17T15:30",
      text: "New tug, first tour",
      color: "blue",
    },
  ];
  let month = "2027-03";
  let selectedId: MonthCalendarItem["id"] | null = null;

  function add() {
    const id = `new-${items.length}`;
    items = [...items, { id, start: `${month}-10`, text: "New entry" }];
    selectedId = id;
  }
</script>

<MonthCalendar {items} today="2027-03-10" bind:month bind:selectedId>
  <Button
    slot="actions"
    kind="ghost"
    size="field"
    icon={Add}
    iconDescription="Add an entry"
    on:click={add}
  />
</MonthCalendar>
