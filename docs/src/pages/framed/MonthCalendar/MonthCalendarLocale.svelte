<script lang="ts">
  import { MonthCalendar } from "carbon-components-svelte";
</script>

<MonthCalendar
  month="2027-03"
  today="2027-03-10"
  locale="de"
  previousLabelText="Vorheriger Monat"
  nextLabelText="Nächster Monat"
  todayText="Heute"
  emptyDayText="Nichts an diesem Tag"
  moreText={(count) => `${count} weitere`}
  countText={(count) => (count === 1 ? "1 Eintrag" : `${count} Einträge`)}
  items={[
    {
      id: "crane",
      start: "2027-03-03",
      end: "2027-03-05",
      text: "Kran 2 außer Betrieb",
      color: "red",
    },
    {
      id: "pilots",
      start: "2027-03-11T14:00",
      text: "Treffen mit den Lotsen",
      color: "teal",
    },
  ]}
/>
