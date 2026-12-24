<script>
  import {
    Button,
    Checkbox,
    Form,
    FormRow,
    NumberInput,
    Select,
    SelectItem,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  let costCenter = "4812";
  let submitted = false;

  $: invalid = submitted && !/^\d{6}$/.test(costCenter);
</script>

<Form
  on:submit={(e) => {
    e.preventDefault();
    submitted = true;
  }}
>
  <Stack gap={7}>
    <FormRow>
      <TextInput
        labelText="Person who approves changes to this system"
        value="Amara Okafor"
      />
      <TextInput
        labelText="Cost center"
        helperText="Six digits, for example 004812"
        bind:value={costCenter}
        {invalid}
        invalidText="Enter six digits"
      />
    </FormRow>
    <FormRow columns={[2, 1, 1]}>
      <TextInput labelText="Host" value="db-01.fra.example.com" />
      <NumberInput labelText="Port" value={5432} hideSteppers />
      <Checkbox labelText="Encrypt" checked />
    </FormRow>
    <FormRow columns={2}>
      <Select labelText="Protocol">
        <SelectItem value="tcp" text="TCP" />
        <SelectItem value="udp" text="UDP" />
      </Select>
    </FormRow>
    <Button type="submit">Create</Button>
  </Stack>
</Form>
