<script>
  import { Button, CountryPicker, Form, Stack } from "carbon-components-svelte";

  let form = null;
  let posted = "";
</script>

<Form
  bind:ref={form}
  on:submit={(e) => {
    e.preventDefault();
    posted = `country=${new FormData(form).get("country")}`;
  }}
>
  <Stack gap={5}>
    <CountryPicker labelText="Billing country" name="country" required />
    <div>
      <Button type="submit">Save</Button>
    </div>
    {#if posted}
      <p>Posted: {posted}</p>
    {/if}
  </Stack>
</Form>
