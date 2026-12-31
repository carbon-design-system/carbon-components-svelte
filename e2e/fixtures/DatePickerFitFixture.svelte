<script lang="ts">
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";
</script>

<!-- Pickers in boxes narrower than their fixed widths. -->
{#each [200, 260] as width}
  <div data-testid="single-{width}" style="width: {width}px; margin: 1rem;">
    <DatePicker datePickerType="single">
      <DatePickerInput labelText="Start date" placeholder="mm/dd/yyyy" />
    </DatePicker>
  </div>
  <div data-testid="range-{width}" style="width: {width}px; margin: 1rem;">
    <DatePicker datePickerType="range">
      <DatePickerInput labelText="From" placeholder="mm/dd/yyyy" />
      <DatePickerInput labelText="To" placeholder="mm/dd/yyyy" />
    </DatePicker>
  </div>
{/each}
<div data-testid="two-months" style="margin: 1rem;">
  <DatePicker
    datePickerType="range"
    months={2}
    valueFrom="12/02/2026"
    valueTo="12/16/2026"
  >
    <DatePickerInput labelText="Maintenance from" />
    <DatePickerInput labelText="Maintenance to" />
  </DatePicker>
</div>
<div data-testid="two-months-inline" style="margin: 1rem;">
  <DatePicker
    inline
    datePickerType="single"
    months={2}
    initialMonth="03/01/2024"
  >
    <DatePickerInput labelText="Release" />
  </DatePicker>
</div>
<div data-testid="single-wide" style="width: 600px; margin: 1rem;">
  <DatePicker datePickerType="single">
    <DatePickerInput labelText="Start date" placeholder="mm/dd/yyyy" />
  </DatePicker>
</div>
<!-- Ranges whose fields differ in what is above and below the input. -->
<div data-testid="range-message" style="margin: 1rem;">
  <DatePicker datePickerType="range">
    <DatePickerInput
      labelText="From"
      invalid
      invalidText="Enter a date after the last freeze, which ended on March 12."
    />
    <DatePickerInput labelText="To" helperText="The last day." />
  </DatePicker>
</div>
<div data-testid="range-label" style="margin: 1rem;">
  <DatePicker datePickerType="range">
    <DatePickerInput labelText="First day of the change freeze" />
    <DatePickerInput labelText="To" helperText="The last day." />
  </DatePicker>
</div>
<div data-testid="range-hidden-label" style="margin: 1rem;">
  <DatePicker datePickerType="range">
    <DatePickerInput labelText="From" helperText="The first day." />
    <DatePickerInput labelText="To" hideLabel />
  </DatePicker>
</div>
