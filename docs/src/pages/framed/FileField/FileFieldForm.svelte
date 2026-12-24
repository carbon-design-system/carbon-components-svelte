<script>
  import {
    Button,
    FileField,
    Form,
    FormGroup,
    TextInput,
  } from "carbon-components-svelte";

  let files = [];
  let sent = "";
</script>

<Form
  on:submit={(event) => {
    event.preventDefault();
    sent = files[0].name;
  }}
>
  <FormGroup>
    <TextInput labelText="Supplier" value="Rheinwerk Logistik GmbH" />
  </FormGroup>
  <FormGroup>
    <FileField
      labelText="Certificate"
      helperText="PEM or CRT, up to 1 MB."
      accept={[".pem", ".crt"]}
      maxFileSize={1_000_000}
      required
      requiredInvalidText="Add the certificate."
      bind:files
    />
  </FormGroup>
  <Button type="submit">Save</Button>
</Form>

{#if sent}
  <p>Sent {sent}</p>
{/if}
