<script>
  import {
    AddressForm,
    addressRules,
    Button,
    createForm,
    ErrorSummary,
    FormSection,
    InlineNotification,
  } from "carbon-components-svelte";

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const form = createForm({
    initialValues: {
      address: {
        country: "DE",
        lines: ["Rheinuferstraße 12"],
        postalCode: "50667",
        locality: "Köln",
      },
    },
    rules: addressRules("address"),
    submit: () => wait(1000),
  });

  const address = form.field("address");
  const { errorList, status } = form;
</script>

<form use:form.node>
  <ErrorSummary
    title={$errorList.length === 1
      ? "Fix 1 error"
      : `Fix ${$errorList.length} errors`}
    errors={$errorList}
  />
  <FormSection titleText="Address">
    <AddressForm
      id={$address.props.id}
      errors={$address.errors}
      bind:value={$address.value}
    />
  </FormSection>
  {#if $status === "sent"}
    <InlineNotification kind="success" title="Address saved." hideCloseButton />
  {/if}
  <Button
    type="submit"
    loading={$status === "sending" || $status === "slow"}
    loadingDescription="Saving"
  >
    Save address
  </Button>
</form>
