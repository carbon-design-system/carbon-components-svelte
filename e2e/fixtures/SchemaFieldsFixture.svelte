<script lang="ts">
  import {
    Button,
    ButtonSet,
    createForm,
    ErrorSummary,
    Form,
    FormSection,
    readSchema,
    SchemaFields,
  } from "carbon-components-svelte";
  import { saved, settings, source } from "../../tests/SchemaFields/source.js";

  const query = new URLSearchParams(location.search);
  const data: Record<string, unknown> = {
    sftp: { "source.type": "sftp" },
    http: { "source.type": "http" },
    filled: saved,
  };

  const { fields, options, toData, toValues } = readSchema(source, settings);
  let sent = "";
  const form = createForm({
    ...options,
    initialValues: toValues(data[query.get("data") ?? ""]),
    submit: (values) => {
      sent = JSON.stringify(toData(values));
    },
  });
  const { errorList } = form;
</script>

<h1>Connect a source</h1>
<Form
  layout={query.has("side") ? "side" : undefined}
  actions={[form.node]}
  data-sent={sent}
>
  {#if $errorList.length > 1}
    <ErrorSummary
      title="Fix {$errorList.length} errors"
      errors={$errorList}
      style="margin-block-end: 2rem"
    />
  {/if}
  <SchemaFields {form} {fields} />
  <FormSection>
    <ButtonSet>
      <Button kind="secondary">Cancel</Button>
      <Button type="submit">Connect</Button>
    </ButtonSet>
  </FormSection>
</Form>

<style>
  h1 {
    margin-block-end: 2rem;
  }
</style>
