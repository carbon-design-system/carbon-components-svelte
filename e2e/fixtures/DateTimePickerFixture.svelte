<script lang="ts">
  import {
    DateTimePicker,
    FluidForm,
    FormRow,
    TextInput,
  } from "carbon-components-svelte";

  const START = "2026-12-12T23:00";
  let starts = START;
  let ends = "2026-12-13T02:30";
  let send = "";
</script>

<FormRow>
  <DateTimePicker
    id="starts"
    labelText="Starts"
    helperText="Saturday"
    bind:value={starts}
  />
  <DateTimePicker id="ends" labelText="Ends" after={starts} bind:value={ends} />
</FormRow>

<FormRow>
  <TextInput
    id="title"
    labelText="A label that is long enough to take two lines in its column"
  />
  <DateTimePicker id="send" labelText="Send" bind:value={send} />
</FormRow>

<DateTimePicker
  id="before"
  labelText="Before"
  after={START}
  value="2026-12-11T02:30"
/>
<DateTimePicker
  id="warn"
  labelText="Warn"
  warn
  warnText="Daily statements run until 12:40 AM"
  value="2026-12-13T00:30"
/>
<DateTimePicker
  id="korean"
  labelText="Korean"
  locale="ko"
  warn
  warnText="Daily statements run until 12:40 AM"
  value="2026-12-24T23:00"
/>
<DateTimePicker id="disabled" labelText="Disabled" disabled value={START} />
<DateTimePicker id="readonly" labelText="Read-only" readonly value={START} />
<DateTimePicker id="xs" size="xs" labelText="Extra small" value={START} />
<DateTimePicker id="sm" size="sm" labelText="Small" value={START} />
<DateTimePicker id="xl" size="xl" labelText="Extra large" value={START} />

<FluidForm>
  <FormRow>
    <DateTimePicker id="fluid" labelText="Starts" value={START} />
    <DateTimePicker
      id="fluid-before"
      labelText="Ends"
      after={START}
      value="2026-12-11T02:30"
    />
  </FormRow>
</FluidForm>

<output data-testid="values">{starts} {ends} {send}</output>
