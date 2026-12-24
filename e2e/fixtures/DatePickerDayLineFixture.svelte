<script lang="ts">
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const props = {
    datePickerType: "single" as const,
    value: "12/10/2026",
    monthSelect: true,
    disabledDates: [
      { from: "12/18/2026", to: "01/03/2027", reason: "Year-end freeze" },
    ],
    dayNote: (date: Date) =>
      ({
        8: { text: "Two other windows", kind: "warning" as const },
        10: "Two other windows, both in Dallas",
        15: { text: "One other window", kind: "warning" as const },
      })[date.getDate()],
  };
  const presets = [
    { label: "Today", value: ({ today }: { today: Date }) => today },
    { label: "Tomorrow", value: new Date(2026, 11, 11) },
    { label: "Next Monday", value: new Date(2026, 11, 14) },
  ];
  const isPopup = new URLSearchParams(location.search).has("popup");
</script>

{#if isPopup}
  <DatePicker {...props} {presets}>
    <DatePickerInput labelText="Change window" />
  </DatePicker>
{:else}
  <div class="pickers">
    <DatePicker inline {...props}>
      <DatePickerInput labelText="Change window" />
    </DatePicker>
    <DatePicker inline {...props} {presets}>
      <DatePickerInput labelText="Change window with shortcuts" />
    </DatePicker>
    <DatePicker inline {...props} months={2} weekNumbers>
      <DatePickerInput labelText="Change window over two months" />
    </DatePicker>
  </div>
{/if}

<style>
  .pickers {
    display: flex;
    flex-wrap: wrap;
    gap: 2rem;
    padding: 1rem;
  }
</style>
