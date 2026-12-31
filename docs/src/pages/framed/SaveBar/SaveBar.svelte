<script>
  import {
    ChangedField,
    createForm,
    NumberInput,
    PasswordInput,
    SaveBar,
    Select,
    SelectItem,
    Stack,
    Toggle,
  } from "carbon-components-svelte";

  const form = createForm({
    initialValues: { zone: "cet", keep: 90, weekly: true, password: "" },
    rules: {
      keep: (value) =>
        value >= 1 && value <= 365 ? "" : "Enter 1 to 365 days.",
    },
    submit: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  });

  const zones = { cet: "Berlin", est: "New York", jst: "Tokyo" };
  const labels = {
    zone: "Time zone",
    keep: "Keep reports for",
    weekly: "Weekly report",
    password: "Mailbox password",
  };

  const zone = form.field("zone");
  const keep = form.field("keep");
  const weekly = form.field("weekly");
  const password = form.field("password");

  form.setValue("zone", "est");
  form.setValue("keep", 30);

  function formatValue(value, name) {
    if (name === "zone") return zones[value];
    if (name === "keep") return `${value} days`;
    if (name === "password") return null;
  }
</script>

<form use:form.node>
  <Stack gap={7} style="padding: 1rem">
    <ChangedField
      changed={$zone.changed}
      savedText={zones[$zone.saved]}
      labelText={labels.zone}
      on:undo={() => form.undo("zone")}
    >
      <Select
        id={$zone.props.id}
        labelText={labels.zone}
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
      labelText={labels.keep}
      on:undo={() => form.undo("keep")}
    >
      <NumberInput
        labelText="{labels.keep} (days)"
        bind:value={$keep.value}
        {...$keep.props}
      />
    </ChangedField>
    <Toggle
      id={$weekly.props.id}
      labelText={labels.weekly}
      bind:toggled={$weekly.value}
    />
    <PasswordInput
      labelText={labels.password}
      autocomplete="new-password"
      bind:value={$password.value}
      {...$password.props}
    />
  </Stack>
  <SaveBar {form} {labels} {formatValue} open />
</form>
