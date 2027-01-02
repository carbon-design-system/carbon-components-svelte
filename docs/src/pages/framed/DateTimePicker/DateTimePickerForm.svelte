<script>
  import { Button, DateTimePicker, Form } from "carbon-components-svelte";

  /** @type {HTMLFormElement} */
  let form;
  let sent = "";

  /** @param {SubmitEvent} event */
  function plan(event) {
    event.preventDefault();
    sent = String(new FormData(form).get("starts"));
  }
</script>

<Form bind:ref={form} on:submit={plan}>
  <DateTimePicker
    labelText="Starts"
    helperText="In Frankfurt (CET)"
    name="starts"
    required
  />
  <Button type="submit">Plan</Button>
</Form>

{#if sent}
  <p>Sent: {sent}</p>
{/if}
