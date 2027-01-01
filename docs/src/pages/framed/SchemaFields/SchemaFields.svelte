<script>
  import {
    Button,
    ButtonSet,
    CodeSnippet,
    createForm,
    ErrorSummary,
    Form,
    FormSection,
    readSchema,
    SchemaFields,
  } from "carbon-components-svelte";

  // What the server answers.
  const host = { type: "string", title: "Host" };
  const port = { type: "integer", title: "Port", minimum: 1, maximum: 65535 };
  const schema = {
    type: "object",
    title: "Source",
    required: ["name", "type"],
    properties: {
      name: { type: "string", title: "Name", maxLength: 40 },
      type: { title: "Type", default: "database" },
    },
    oneOf: [
      {
        title: "Database",
        required: ["connection", "tables"],
        properties: {
          type: { const: "database" },
          connection: {
            type: "object",
            title: "Connection",
            required: ["host", "port"],
            properties: {
              host,
              port: { ...port, default: 5432 },
              tls: { type: "boolean", title: "Encrypt", default: true },
            },
          },
          tables: {
            type: "array",
            title: "Tables",
            minItems: 1,
            items: {
              type: "object",
              title: "Table",
              required: ["name", "load"],
              properties: {
                name: { type: "string", title: "Name" },
                load: { title: "Load", default: "all", enum: ["all", "new"] },
              },
            },
          },
        },
      },
      {
        title: "SFTP",
        required: ["connection"],
        properties: {
          type: { const: "sftp" },
          connection: {
            type: "object",
            title: "Connection",
            required: ["host", "port", "key"],
            properties: {
              host,
              port: { ...port, default: 22 },
              key: { type: "string", title: "Private key" },
            },
          },
        },
      },
    ],
  };

  const { fields, options, toData } = readSchema(schema, {
    ui: {
      "connection.key": { widget: "textarea", helperText: "OpenSSH format" },
    },
    rows: [{ names: ["connection.host", "connection.port"], columns: [3, 1] }],
  });

  let sent = "";

  const form = createForm({
    ...options,
    submit: (values) => {
      sent = JSON.stringify(toData(values), null, 2);
    },
  });
  const { errorList } = form;
</script>

<Form actions={[form.node]}>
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
      <Button kind="secondary" type="reset">Reset</Button>
      <Button type="submit">Connect</Button>
    </ButtonSet>
  </FormSection>
</Form>

{#if sent}
  <CodeSnippet
    type="multi"
    code={sent}
    style="max-inline-size: 42rem; margin-block-start: 2rem"
  />
{/if}
