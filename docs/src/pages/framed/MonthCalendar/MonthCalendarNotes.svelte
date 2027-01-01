<script lang="ts">
  import { MonthCalendar } from "carbon-components-svelte";

  const holidays = new Map([
    ["3/26", "Good Friday"],
    ["3/29", "Easter Monday"],
  ]);

  function dayNote(date: Date) {
    const day = `${date.getMonth() + 1}/${date.getDate()}`;
    if (day === "3/18") return { text: "Storm", kind: "warning" as const };
    return holidays.get(day);
  }
</script>

<MonthCalendar
  month="2027-03"
  today="2027-03-10"
  {dayNote}
  items={[
    {
      id: "away",
      start: "2027-03-22",
      end: "2027-04-02",
      text: "Omar Haddad away",
    },
    {
      id: "closed",
      start: "2027-03-29",
      text: "Yard closed",
      color: "red",
    },
  ]}
/>
