<script>
  import {
    ChangedField,
    createForm,
    FormRow,
    NumberInput,
    Select,
    SelectItem,
    Stack,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";

  const form = createForm({
    initialValues: {
      name: "Billing Europe",
      zone: "cet",
      keep: 90,
      weekly: true,
    },
    required: { name: "Enter a name." },
    rules: {
      keep: (value) =>
        value >= 1 && value <= 365 ? "" : "Enter 1 to 365 days.",
    },
  });

  const zones = { cet: "Berlin", est: "New York", jst: "Tokyo" };

  const name = form.field("name");
  const zone = form.field("zone");
  const keep = form.field("keep");
  const weekly = form.field("weekly");

  form.setValue("zone", "est");
  form.setValue("keep", 30);
</script>

<form use:form.node>
  <Stack gap={7}>
    <ChangedField
      changed={$name.changed}
      invalid={$name.props.invalid}
      savedText={$name.saved}
      labelText="Name"
      on:undo={() => form.undo("name")}
    >
      <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
    </ChangedField>
    <FormRow>
      <ChangedField
        changed={$zone.changed}
        savedText={zones[$zone.saved]}
        labelText="Time zone"
        on:undo={() => form.undo("zone")}
      >
        <Select
          id={$zone.props.id}
          labelText="Time zone"
          bind:selected={$zone.value}
        >
          {#each Object.entries(zones) as [value, text] (value)}
            <SelectItem {value} {text} />
          {/each}
        </Select>
      </ChangedField>
      <ChangedField
        changed={$keep.changed}
        invalid={$keep.props.invalid}
        savedText="{$keep.saved} days"
        labelText="Keep reports for"
        on:undo={() => form.undo("keep")}
      >
        <NumberInput
          labelText="Keep reports for (days)"
          helperText="1 to 365"
          bind:value={$keep.value}
          {...$keep.props}
        />
      </ChangedField>
    </FormRow>
    <ChangedField
      changed={$weekly.changed}
      savedText={$weekly.saved ? "on" : "off"}
      labelText="Weekly report"
      on:undo={() => form.undo("weekly")}
    >
      <Toggle
        id={$weekly.props.id}
        labelText="Weekly report"
        bind:toggled={$weekly.value}
      />
    </ChangedField>
  </Stack>
</form>
