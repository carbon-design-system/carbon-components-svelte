<script>
  import {
    Button,
    createForm,
    DescriptionList,
    DescriptionListItem,
    Stack,
    Stepper,
    TextInput,
  } from "carbon-components-svelte";

  const steps = ["Company", "Account", "First user", "Check"];
  const FIELDS = [["name", "vat"], ["iban", "purpose"], ["email"]];
  const LABELS = {
    name: "Name",
    vat: "VAT number",
    iban: "Settles with (IBAN)",
    purpose: "Used for",
    email: "Email",
  };

  const form = createForm({
    initialValues: {
      name: "Kattegat Marine AB",
      vat: "SE556677889901",
      iban: "SE45 5000 0000 0583 9825 7466",
      purpose: "",
      email: "elsa@kattegat-marine.example",
    },
    required: {
      name: "Enter the company’s name.",
      vat: "Enter the VAT number.",
      iban: "Enter the IBAN.",
      email: "Enter an email address.",
    },
    submit: async ({ vat }) => {
      // For demo purposes only: stands in for the request.
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (vat === "SE556677889901") {
        return { errors: { vat: "Another customer has this number." } };
      }
    },
  });
  const { values, errors } = form;
  const name = form.field("name");
  const vat = form.field("vat");
  const iban = form.field("iban");
  const purpose = form.field("purpose");
  const email = form.field("email");

  $: invalidSteps = FIELDS.flatMap((keys, index) =>
    keys.some((key) => $errors[key]) ? [index] : [],
  );
</script>

<Stepper
  vertical
  {steps}
  {invalidSteps}
  actions={[form.node]}
  validate={(index) => form.validate(FIELDS[index])}
  submit={form.submit}
  submitText="Open the account"
  submittingDescription="Opening the account"
  let:currentIndex
  let:submitted
  let:change
>
  <Stack gap={6}>
    {#if submitted}
      <h4>The account is open</h4>
      <p>{$name.value} can send payments now.</p>
    {:else if currentIndex === 0}
      <h4>Company</h4>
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
      <h4>Account</h4>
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
      <h4>First user</h4>
      <TextInput
        {...$email.props}
        type="email"
        labelText={LABELS.email}
        bind:value={$email.value}
      />
    {:else}
      <h4>Check the answers</h4>
      {#each FIELDS as keys, index (steps[index])}
        <Stack gap={3} tag="section">
          <Stack
            orientation="horizontal"
            justify="space-between"
            align="center"
          >
            <h5>{steps[index]}</h5>
            <Button kind="ghost" size="small" on:click={() => change(index)}>
              Change
              <span class="bx--visually-hidden">{steps[index]}</span>
            </Button>
          </Stack>
          <DescriptionList layout="horizontal" gap={3}>
            {#each keys as key (key)}
              <DescriptionListItem term={LABELS[key]}>
                {$values[key] || "–"}
              </DescriptionListItem>
            {/each}
          </DescriptionList>
        </Stack>
      {/each}
    {/if}
  </Stack>
</Stepper>
