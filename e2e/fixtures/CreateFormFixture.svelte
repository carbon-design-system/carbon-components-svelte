<script>
  import {
    Button,
    Checkbox,
    createForm,
    Dropdown,
    ErrorSummary,
    NumberInput,
    Stack,
    TextInput,
  } from "carbon-components-svelte";
  import CreateFormPhone from "./CreateFormPhone.svelte";

  const LOWERCASE = /^[a-z-]*$/;

  const params = new URLSearchParams(location.search);
  const theme = params.get("theme");
  if (theme) document.documentElement.setAttribute("theme", theme);

  const form = createForm({
    id: "supplier",
    initialValues: {
      name: "",
      keep: 90,
      region: "eu",
      terms: false,
      phones: [{ number: "030 1" }, { number: "030 2" }],
    },
    required: {
      name: "Enter a name.",
      "phones.*.number": "Enter a phone number, or remove the row.",
      terms: "Accept the terms.",
    },
    rules: {
      name: (value) =>
        LOWERCASE.test(value) ? "" : "Use lowercase letters and hyphens.",
      keep: (value) =>
        value >= 1 && value <= 365 ? "" : "Enter 1 to 365 days.",
      region: (value) =>
        value === "us" ? "US South is full. Choose another region." : "",
    },
    checks: {
      name: (value) =>
        Promise.resolve(value === "orders" ? "orders is taken." : ""),
    },
    submit: (values) =>
      values.name === "refused"
        ? { errors: { name: "The server refused this name." } }
        : new Promise((resolve) => setTimeout(resolve, 200)),
  });
  const { changes, errorList, status } = form;
  const name = form.field("name");
  const keep = form.field("keep");
  const region = form.field("region");
  const terms = form.field("terms");
  const phones = form.rows("phones");
</script>

<form use:form.node style:max-width="32rem">
  <Stack gap={6}>
    <ErrorSummary
      errors={$errorList}
      title="Fix {$errorList.length} {$errorList.length === 1
        ? 'error'
        : 'errors'}"
    />
    <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
    <NumberInput
      labelText="Keep reports for"
      helperText="Days"
      bind:value={$keep.value}
      {...$keep.props}
    />
    <Dropdown
      labelText="Region"
      items={[
        { id: "eu", text: "Frankfurt" },
        { id: "us", text: "US South" },
      ]}
      bind:selectedId={$region.value}
      {...$region.props}
    />
    {#each $phones as id, index (id)}
      <CreateFormPhone {form} {index} />
    {/each}
    <Checkbox
      labelText="I accept the terms"
      bind:checked={$terms.value}
      {...$terms.props}
    />
    <div>
      <Button type="submit">Save</Button>
      <Button type="reset" kind="secondary">Discard</Button>
    </div>
    <p data-testid="state">
      {$status}: {$changes.map((change) => change.name).join(", ")}
    </p>
  </Stack>
</form>
