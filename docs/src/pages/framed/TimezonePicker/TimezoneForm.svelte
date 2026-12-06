<script>
  import {
    Button,
    Form,
    Stack,
    TimezonePicker,
  } from "carbon-components-svelte";

  let form = null;
  let posted = "";
</script>

<Form
  bind:ref={form}
  on:submit={(e) => {
    e.preventDefault();
    posted = `timezone=${new FormData(form).get("timezone")}`;
  }}
>
  <Stack gap={5}>
    <TimezonePicker labelText="Time zone" name="timezone" required />
    <div>
      <Button type="submit">Save</Button>
    </div>
    {#if posted}
      <p>Posted: {posted}</p>
    {/if}
  </Stack>
</Form>
