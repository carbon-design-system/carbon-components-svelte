<script>
  import {
    Button,
    Form,
    FormRow,
    FormSection,
    NumberInput,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";
</script>

<Form layout="side" on:submit={(e) => e.preventDefault()}>
  <FormSection
    titleText="Database"
    descriptionText="The name is part of the address, so it can't change later."
  >
    <TextInput labelText="Name" value="billing-prod" />
    <FormRow columns={3}>
      <NumberInput labelText="vCPU" value={4} />
      <NumberInput labelText="Memory (GiB)" value={16} />
      <NumberInput labelText="Disk (GiB)" value={250} />
    </FormRow>
  </FormSection>
  <FormSection
    titleText="Backups"
    descriptionText="A backup runs each night and is kept for 30 days."
  >
    <Toggle labelText="Nightly backup" toggled />
  </FormSection>
  <FormSection>
    <div><Button type="submit">Create</Button></div>
  </FormSection>
</Form>
