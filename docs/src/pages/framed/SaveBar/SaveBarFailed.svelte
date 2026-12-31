<script>
  import {
    createForm,
    SaveBar,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  let attempts = 0;

  const form = createForm({
    initialValues: { name: "Billing Europe" },
    required: { name: "Enter a name." },
    submit: async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      attempts += 1;
      if (attempts === 1) throw new Error("The server doesn't answer.");
    },
  });
  const name = form.field("name");

  form.setValue("name", "Billing EMEA");
</script>

<form use:form.node>
  <Stack gap={7} style="padding: 1rem">
    <TextInput
      labelText="Workspace"
      helperText="Save fails the first time."
      bind:value={$name.value}
      {...$name.props}
    />
  </Stack>
  <SaveBar
    {form}
    labels={{ name: "Workspace" }}
    failedText={(error) => `Not saved. ${error.message}`}
  />
</form>
