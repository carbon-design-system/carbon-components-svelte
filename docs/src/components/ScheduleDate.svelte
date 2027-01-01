<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  export let field;
  export let store;
</script>

<DatePicker
  datePickerType="single"
  dateFormat="Y-m-d"
  bind:value={$store.value}
>
  <DatePickerInput
    labelText={field.label}
    helperText={field.helperText}
    {...$store.props}
  />
</DatePicker>
