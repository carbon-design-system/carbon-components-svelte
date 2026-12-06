<script>
  import {
    Button,
    Form,
    LanguagePicker,
    Stack,
  } from "carbon-components-svelte";

  let form = null;
  let posted = "";
</script>

<Form
  bind:ref={form}
  on:submit={(e) => {
    e.preventDefault();
    posted = `language=${new FormData(form).get("language")}`;
  }}
>
  <Stack gap={5}>
    <LanguagePicker labelText="Content language" name="language" required />
    <div>
      <Button type="submit">Save</Button>
    </div>
    {#if posted}
      <p>Posted: {posted}</p>
    {/if}
  </Stack>
</Form>
