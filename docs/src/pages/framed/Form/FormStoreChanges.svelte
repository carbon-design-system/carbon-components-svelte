<script>
  import {
    Button,
    ButtonSet,
    createForm,
    NumberInput,
    Stack,
    Text,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";

  const form = createForm({
    initialValues: { name: "Billing Europe", keep: 90, weekly: true },
    required: { name: "Enter a name." },
    rules: {
      keep: (value) =>
        value >= 1 && value <= 365 ? "" : "Enter 1 to 365 days.",
    },
    submit: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  });

  const labels = {
    name: "Name",
    keep: "Keep reports for",
    weekly: "Weekly report",
  };

  const name = form.field("name");
  const keep = form.field("keep");
  const weekly = form.field("weekly");
  const { changes, dirty, status } = form;

  $: sending = $status === "sending" || $status === "slow";
</script>

<form use:form.node>
  <Stack gap={6}>
    <TextInput
      labelText={labels.name}
      bind:value={$name.value}
      {...$name.props}
    />
    <NumberInput
      labelText={labels.keep}
      helperText={$keep.changed ? `Days. Was ${$keep.saved}.` : "Days"}
      bind:value={$keep.value}
      {...$keep.props}
    />
    <Toggle
      id={$weekly.props.id}
      labelText={labels.weekly}
      bind:toggled={$weekly.value}
    />
    <Text role="status">
      {#if $dirty}
        Changed: {$changes.map((change) => labels[change.name]).join(", ")}
      {:else if $status === "sent"}
        Saved
      {:else}
        No changes
      {/if}
    </Text>
    <ButtonSet>
      <Button type="reset" kind="secondary" disabled={!$dirty || sending}>
        Discard
      </Button>
      <Button type="submit" loading={sending} loadingDescription="Saving">
        Save
      </Button>
    </ButtonSet>
  </Stack>
</form>
