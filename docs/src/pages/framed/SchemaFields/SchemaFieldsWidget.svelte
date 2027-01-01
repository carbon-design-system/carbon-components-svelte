<script>
  import {
    Button,
    ButtonSet,
    createForm,
    Form,
    FormSection,
    readSchema,
    SchemaFields,
  } from "carbon-components-svelte";
  import ScheduleDate from "../../../components/ScheduleDate.svelte";

  const { fields, options, toData } = readSchema({
    type: "object",
    required: ["start"],
    properties: {
      start: { type: "string", format: "date", title: "First run" },
      end: { type: "string", format: "date", title: "Last run" },
      weekends: { type: "boolean", title: "Also on weekends" },
    },
  });

  const form = createForm({
    ...options,
    submit: (values) => console.log(toData(values)),
  });
</script>

<Form actions={[form.node]}>
  <SchemaFields {form} {fields} widgets={{ date: ScheduleDate }} />
  <FormSection>
    <ButtonSet>
      <Button kind="secondary" type="reset">Reset</Button>
      <Button type="submit">Save</Button>
    </ButtonSet>
  </FormSection>
</Form>
