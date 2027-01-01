<script lang="ts">
  import { createForm } from "carbon-components-svelte/Form/create-form";
  import SchemaFields from "carbon-components-svelte/SchemaFields/SchemaFields.svelte";
  import {
    readSchema,
    type ReadSchemaOptions,
  } from "carbon-components-svelte/SchemaFields/read-schema";
  import SchemaFieldsWidget from "./SchemaFieldsWidget.test.svelte";

  export let schema: Record<string, unknown>;
  export let settings: ReadSchemaOptions = {};
  export let data: unknown = undefined;
  export let onSubmit: (data: Record<string, unknown>) => void = () => {};

  const { fields, options, toData, toValues } = readSchema(schema, settings);
  const form = createForm({
    ...options,
    initialValues: toValues(data),
    submit: (values) => onSubmit(toData(values)),
  });
</script>

<form use:form.node>
  <SchemaFields {form} {fields} widgets={{ date: SchemaFieldsWidget }} />
  <button type="submit">Save</button>
</form>
