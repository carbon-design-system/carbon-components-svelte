<script lang="ts">
  import {
    createForm,
    Form,
    readSchema,
    SchemaFields,
  } from "carbon-components-svelte";

  const time = (title: string) => ({
    type: "string",
    title,
    pattern: "^\\d\\d:\\d\\d$",
  });
  const hours = {
    type: "object",
    title: "Hours",
    properties: {
      open: time("Opens"),
      close: time("Closes"),
      holidays: {
        type: "object",
        title: "Holidays",
        description: "Empty when closed",
        properties: { open: time("From"), close: time("To") },
      },
    },
  };
  const tugs = {
    type: "array",
    title: "Tugs",
    readOnly: true,
    minItems: 1,
    items: {
      type: "object",
      title: "Tug",
      properties: {
        name: { type: "string", title: "Name" },
        pull: { type: "number", title: "Pull in tonnes" },
      },
    },
  };
  const schema = {
    type: "object",
    properties: {
      tugs,
      office: {
        type: "object",
        title: "Office",
        description: "Where papers go",
        properties: {
          street: { type: "string", title: "Street" },
          hours,
          phones: {
            type: "array",
            title: "Phones",
            items: {
              type: "object",
              title: "Phone",
              properties: { number: { type: "string", title: "Number" } },
            },
          },
        },
      },
      berths: {
        type: "array",
        title: "Berths",
        items: {
          type: "object",
          title: "Berth",
          properties: {
            name: { type: "string", title: "Berth name" },
            hours,
            crews: { ...tugs, title: "Crews" },
          },
        },
      },
    },
  };
  const list = [
    { name: "Bugsier 7", pull: 60 },
    { name: "Fairplay 2", pull: 45 },
  ];

  const { fields, options, toValues } = readSchema(schema);
  const form = createForm({
    ...options,
    initialValues: toValues({
      tugs: list,
      office: { phones: [{ number: "040 1200" }] },
      berths: [{ name: "Kai 4", crews: list }],
    }),
  });
  const layout = new URLSearchParams(location.search).has("side")
    ? "side"
    : undefined;
</script>

<h1>Harbor</h1>
<Form {layout} actions={[form.node]}>
  <SchemaFields {form} {fields} />
</Form>
