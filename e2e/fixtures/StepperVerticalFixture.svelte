<script lang="ts">
  import {
    Button,
    createForm,
    DescriptionList,
    DescriptionListItem,
    FormRow,
    Stack,
    Stepper,
    TextInput,
  } from "carbon-components-svelte";

  // ?step: the open step, ?empty: nothing is filled in, ?refuse: the server
  // refuses the VAT number, ?width: in px.
  const params = new URLSearchParams(location.search);
  const width = Number(params.get("width"));
  const isEmpty = params.has("empty");

  const STEPS = [
    { title: "Company", fields: ["name", "vat"] },
    { title: "Account", fields: ["iban", "purpose"] },
    { title: "First user", fields: ["person", "email"] },
  ] as const;
  const LABELS = {
    name: "Name",
    vat: "VAT number",
    iban: "Settles with (IBAN)",
    purpose: "Used for",
    person: "Full name",
    email: "Email",
  };

  const form = createForm({
    initialValues: {
      name: isEmpty ? "" : "Kattegat Marine AB",
      vat: isEmpty ? "" : "SE556677889901",
      iban: isEmpty ? "" : "SE45 5000 0000 0583 9825 7466",
      purpose: isEmpty ? "" : "Payments to suppliers",
      person: isEmpty ? "" : "Elsa Nyström",
      email: isEmpty ? "" : "elsa@kattegat-marine.example",
    },
    required: {
      name: "Enter the company’s name.",
      vat: "Enter the VAT number.",
      iban: "Enter the IBAN.",
      person: "Enter a name.",
      email: "Enter an email address.",
    },
    submit: ({ vat }) => {
      if (params.has("refuse") && vat === "SE556677889901") {
        return { errors: { vat: "Another customer has this number." } };
      }
    },
  });
  const { values, errors } = form;
  const fields = {
    name: form.field("name"),
    vat: form.field("vat"),
    iban: form.field("iban"),
    purpose: form.field("purpose"),
    person: form.field("person"),
    email: form.field("email"),
  };
  const { name, vat, iban, purpose, person, email } = fields;

  let currentIndex = Number(params.get("step"));

  $: invalidSteps = STEPS.flatMap(({ fields }, i) =>
    fields.some((key) => $errors[key]) ? [i] : [],
  );
</script>

<div style:max-inline-size={width ? `${width}px` : undefined}>
  <Stepper
    vertical
    steps={[...STEPS.map(({ title }) => title), "Check"]}
    bind:currentIndex
    {invalidSteps}
    actions={[form.node]}
    validate={(index) => form.validate(STEPS[index]?.fields)}
    submit={form.submit}
    submitText="Open the account"
    let:currentIndex
    let:submitted
    let:change
  >
    <Stack gap={6}>
      {#if submitted}
        <h1>The account is open</h1>
        <p>{$person.value} got an email to sign in.</p>
      {:else if currentIndex === 0}
        <h1>Company</h1>
        <TextInput
          {...$name.props}
          labelText={LABELS.name}
          bind:value={$name.value}
        />
        <TextInput
          {...$vat.props}
          labelText={LABELS.vat}
          bind:value={$vat.value}
        />
      {:else if currentIndex === 1}
        <h1>Account</h1>
        <TextInput
          {...$iban.props}
          labelText={LABELS.iban}
          bind:value={$iban.value}
        />
        <TextInput
          {...$purpose.props}
          labelText="{LABELS.purpose} (optional)"
          bind:value={$purpose.value}
        />
      {:else if currentIndex === 2}
        <h1>First user</h1>
        <FormRow>
          <TextInput
            {...$person.props}
            labelText={LABELS.person}
            bind:value={$person.value}
          />
          <TextInput
            {...$email.props}
            type="email"
            labelText={LABELS.email}
            bind:value={$email.value}
          />
        </FormRow>
      {:else}
        <h1>Check the answers</h1>
        {#each STEPS as { title, fields }, i (title)}
          <section>
            <h2>{title}</h2>
            <Button kind="ghost" size="small" on:click={() => change(i)}>
              Change
              <span class="bx--visually-hidden">{title}</span>
            </Button>
            <DescriptionList layout="horizontal" gap={3}>
              {#each fields as key (key)}
                <DescriptionListItem term={LABELS[key]}>
                  {$values[key] || "–"}
                </DescriptionListItem>
              {/each}
            </DescriptionList>
          </section>
        {/each}
      {/if}
    </Stack>
  </Stepper>
</div>
