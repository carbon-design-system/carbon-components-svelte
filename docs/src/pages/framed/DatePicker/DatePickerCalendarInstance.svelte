<script>
  import {
    Button,
    DatePicker,
    DatePickerInput,
    Stack,
  } from "carbon-components-svelte";

  let calendar = null;
  let weekendsDisabled = false;

  const weekends = [(date) => date.getDay() === 0 || date.getDay() === 6];
</script>

<Stack gap={4}>
  <DatePicker
    datePickerType="single"
    bind:calendar
    disabledDates={weekendsDisabled ? weekends : []}
  >
    <DatePickerInput labelText="Appointment" placeholder="mm/dd/yyyy" />
  </DatePicker>
  <Stack gap={3} orientation="horizontal">
    <Button kind="tertiary" on:click={() => calendar?.open()}
      >Open calendar</Button
    >
    <Button
      kind="tertiary"
      on:click={() => (weekendsDisabled = !weekendsDisabled)}
    >
      {weekendsDisabled ? "Enable" : "Disable"}
      weekends
    </Button>
  </Stack>
</Stack>
