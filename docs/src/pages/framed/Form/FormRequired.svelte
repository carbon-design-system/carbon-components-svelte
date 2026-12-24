<script>
  import {
    Button,
    Form,
    NumberInput,
    PasswordInput,
    Stack,
    TextArea,
    TextInput,
    TimePicker,
  } from "carbon-components-svelte";

  let submitted = false;
</script>

<Form
  on:submit={(e) => {
    e.preventDefault();
    submitted = true;
  }}
>
  <Stack gap={6}>
    <TextInput required name="service" labelText="Service name" />
    <NumberInput
      required
      allowEmpty
      name="port"
      labelText="Port"
      value={null}
    />
    <PasswordInput required name="key" labelText="API key" />
    <TextArea required name="purpose" labelText="Purpose" />
    <TimePicker required name="start" labelText="Start time" />
    <div>
      <Button type="submit">Create</Button>
    </div>
    {#if submitted}
      <p>Created.</p>
    {/if}
  </Stack>
</Form>
