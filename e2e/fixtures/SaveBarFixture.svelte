<script lang="ts">
  import {
    ChangedField,
    Checkbox,
    CheckboxGroup,
    createForm,
    DatePicker,
    DatePickerInput,
    Dropdown,
    FormRow,
    PasswordInput,
    SaveBar,
    Select,
    SelectItem,
    Stack,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";

  // `?long` adds fields, `?changed` starts with changes, `?fail` fails to
  // save, `?slow` never answers, and `?outside` has the bar after the form.
  // `?last=dropdown` or `?last=date` ends with that field, `&row` in a row.
  const params = new URLSearchParams(window.location.search);
  const last = params.get("last");
  const more = params.has("long")
    ? Array.from({ length: 24 }, (_, i) => `field${i + 1}`)
    : [];

  type Values = {
    name: string;
    zone: string;
    weekly: boolean;
    groups: string[];
    password: string;
    [more: string]: string | boolean | string[];
  };

  const form = createForm({
    initialValues: {
      name: "Billing Europe",
      zone: "cet",
      weekly: true,
      groups: ["Owners"],
      password: "",
      ...Object.fromEntries(more.map((name) => [name, ""])),
    } as Values,
    required: { name: "Enter a name." },
    submit: () => {
      if (params.has("slow")) return new Promise<void>(() => {});
      if (params.has("fail")) throw new Error("The server doesn't answer.");
    },
  });
  const { values } = form;
  const zones: Record<string, string> = { cet: "Berlin", est: "New York" };
  const labels: Record<string, string> = {
    name: "Name",
    zone: "Time zone",
    weekly: "Weekly report",
    groups: "Who gets it",
    password: "Password",
    ...Object.fromEntries(more.map((name, i) => [name, `Field ${i + 1}`])),
  };

  const name = form.field("name");
  const zone = form.field("zone");
  const weekly = form.field("weekly");
  const groups = form.field("groups");
  const password = form.field("password");

  if (params.has("changed")) {
    form.setValue("zone", "est");
    form.setValue("weekly", false);
    form.setValue("groups", ["Owners", "Finance", "Legal"]);
    form.setValue("password", "correct horse");
  }

  const formatValue = (value: string, field: string) => {
    if (field === "zone") return zones[value];
    if (field === "password") return null;
    return undefined;
  };
  const failedText = (error: Error) => `Not saved. ${error.message}`;
</script>

<main style="max-inline-size: 44rem">
  <form use:form.node>
    <Stack gap={7} style="padding: 1rem">
      <h1 class="bx--type-heading-03">Billing workspace</h1>
      <ChangedField
        changed={$name.changed}
        invalid={$name.props.invalid}
        savedText={$name.saved}
        labelText="Name"
        on:undo={() => form.undo("name")}
      >
        <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
      </ChangedField>
      <Select
        id={$zone.props.id}
        labelText="Time zone"
        bind:selected={$zone.value}
      >
        <SelectItem value="cet" text="Berlin" />
        <SelectItem value="est" text="New York" />
      </Select>
      <Toggle
        id={$weekly.props.id}
        labelText="Weekly report to all owners"
        bind:toggled={$weekly.value}
      />
      <CheckboxGroup legendText="Who gets it" bind:selected={$groups.value}>
        <Checkbox value="Owners" labelText="Owners" />
        <Checkbox value="Finance" labelText="Finance" />
        <Checkbox value="Legal" labelText="Legal" />
      </CheckboxGroup>
      <PasswordInput
        id={$password.props.id}
        labelText="Password of the mailbox"
        bind:value={$password.value}
      />
      {#each more as field, i (field)}
        <TextInput
          labelText="Field {i + 1}"
          value={String($values[field])}
          on:input={({ detail }) => form.setValue(field, detail)}
        />
      {/each}
      {#if last}
        <svelte:component this={params.has("row") ? FormRow : Stack}>
          {#if last === "date"}
            <DatePicker datePickerType="single">
              <DatePickerInput labelText="Last" placeholder="mm/dd/yyyy" />
            </DatePicker>
          {:else}
            <Dropdown
              labelText="Last"
              selectedId="ber"
              items={[
                { id: "ber", text: "Berlin" },
                { id: "tok", text: "Tokyo" },
                { id: "sao", text: "São Paulo" },
              ]}
            />
          {/if}
        </svelte:component>
      {/if}
    </Stack>
    {#if !params.has("outside")}
      <SaveBar {form} {labels} {formatValue} {failedText} />
    {/if}
  </form>
  {#if params.has("outside")}
    <SaveBar {form} {labels} {formatValue} {failedText} />
  {/if}
</main>
