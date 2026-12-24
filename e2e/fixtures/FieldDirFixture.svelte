<script lang="ts">
  import {
    ComboBox,
    DatePicker,
    DatePickerInput,
    NumberInput,
    PasswordInput,
    Search,
    Stack,
    TextArea,
    TextInput,
    TimePicker,
  } from "carbon-components-svelte";

  // The direction set on every field, if any.
  const dir = (new URLSearchParams(location.search).get("dir") ?? undefined) as
    "ltr" | "rtl" | undefined;
</script>

<div dir="rtl" style="max-inline-size: 20rem">
  <Stack gap={6}>
    <TextInput
      {dir}
      labelText="IBAN"
      invalid
      invalidText="This IBAN is too short"
      value="DE89 3704 0044 0532"
    />
    <PasswordInput
      {dir}
      labelText="API key"
      type="text"
      value="DE89 3704 0044 0532"
    />
    <NumberInput {dir} labelText="Amount" value={1234} />
    <TimePicker
      {dir}
      labelText="Start time"
      invalid
      invalidText="Enter a later time"
      value="10:30"
    />
    <DatePicker value="03/15/2027">
      <DatePickerInput {dir} labelText="Due date" />
    </DatePicker>
    <TextArea
      {dir}
      labelText="Address"
      invalid
      invalidText="Enter a street"
      value="DE89 3704 0044"
    />
    <Search {dir} labelText="Search" value="DE89 3704 0044" />
    <ComboBox
      {dir}
      labelText="Account"
      selectedId="0"
      items={[{ id: "0", text: "DE89 3704 0044 0532" }]}
    />
  </Stack>
</div>
