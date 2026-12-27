<script>
  import { occurrences, RecurrencePicker } from "carbon-components-svelte";

  const startDate = new Date(2026, 11, 3, 2);
  const freeze = [new Date(2026, 11, 18), new Date(2027, 0, 3)];

  /** @param {Date} date */
  const disabledReason = (date) =>
    date >= freeze[0] && date <= freeze[1]
      ? "Year-end freeze, Dec 18 – Jan 3"
      : undefined;

  /** @param {Date} date */
  const dayNote = (date) =>
    date.getDate() === 15
      ? {
          text: "Payroll runs from 2 to 5 AM",
          kind: /** @type {const} */ ("warning"),
        }
      : undefined;

  let value = "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=10";
  let rule = null;
  let disabledAction = "skip";

  $: dates = rule
    ? occurrences(rule, startDate, { disabledReason, disabledAction })
    : [];
</script>

<RecurrencePicker
  {startDate}
  {disabledReason}
  {dayNote}
  bind:value
  bind:rule
  bind:disabledAction
/>

<p>{dates.length} windows</p>
