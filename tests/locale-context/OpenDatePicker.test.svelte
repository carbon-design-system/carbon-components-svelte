<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
</script>

<DatePicker datePickerType="single" value="11/06/2026" open {...$$restProps}>
  <DatePickerInput labelText="Day" />
</DatePicker>
