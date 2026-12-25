<script>
  import {
    Button,
    createForm,
    ErrorSummary,
    InlineNotification,
    NumberInput,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const NAME = /^[a-z0-9-]*$/;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const form = createForm({
    initialValues: { name: "", disk: 250, mail: "" },
    required: {
      name: "Enter a name for the database.",
      mail: "Enter an email address for alerts.",
    },
    rules: {
      name: (value) =>
        NAME.test(value)
          ? ""
          : "Use lowercase letters, numbers and hyphens in the name.",
      disk: (value) =>
        value >= 5 && value <= 4096 ? "" : "Enter 5 to 4,096 GiB.",
    },
    // Stand-in for a request that looks for the name.
    checks: {
      name: async (value) => {
        await wait(500);
        return value === "orders" ? "orders is taken. Try orders-2." : "";
      },
    },
    submit: () => wait(1000),
  });

  const name = form.field("name");
  const disk = form.field("disk");
  const mail = form.field("mail");
  const { errorList, status } = form;
</script>

<form use:form.node>
  <Stack gap={6}>
    <ErrorSummary
      title={$errorList.length === 1
        ? "Fix 1 error"
        : `Fix ${$errorList.length} errors`}
      errors={$errorList}
    />
    <TextInput
      labelText="Name"
      helperText={$name.checking
        ? "Looking for the name"
        : "orders is taken, for this example"}
      bind:value={$name.value}
      {...$name.props}
    />
    <NumberInput
      labelText="Disk (GiB)"
      bind:value={$disk.value}
      {...$disk.props}
    />
    <TextInput
      labelText="Email for alerts"
      type="email"
      bind:value={$mail.value}
      {...$mail.props}
    />
    {#if $status === "sent"}
      <InlineNotification
        kind="success"
        title="The database is being created."
        hideCloseButton
      />
    {/if}
    <Button
      type="submit"
      loading={$status === "sending" || $status === "slow"}
      loadingDescription="Creating"
    >
      Create database
    </Button>
  </Stack>
</form>
