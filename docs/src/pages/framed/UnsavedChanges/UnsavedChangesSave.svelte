<script>
  import {
    Button,
    createUnsavedChanges,
    Form,
    NumberInput,
    Stack,
    Text,
    TextInput,
    trackUnsavedChanges,
    UnsavedChangesPrompt,
  } from "carbon-components-svelte";

  const unsaved = createUnsavedChanges({ beforeUnload: false });

  let saved = { timeZone: "Europe/Berlin", keep: 90 };
  let values = { ...saved };
  let invalid = false;
  let page = "Settings";

  $: changes = [
    values.timeZone !== saved.timeZone && "Time zone",
    values.keep !== saved.keep && "Keep reports for",
  ].filter(Boolean);

  async function save() {
    invalid = !(values.keep >= 1 && values.keep <= 365);
    if (invalid) return false;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    saved = { ...values };
    return true;
  }

  async function openReports() {
    if (!(await unsaved.guard())) return;
    values = { ...saved };
    page = "Reports";
  }
</script>

{#if page === "Settings"}
  <Stack gap={6}>
    <Form actions={[[trackUnsavedChanges, { store: unsaved }]]}>
      <Stack gap={6}>
        <TextInput labelText="Time zone" bind:value={values.timeZone} />
        <NumberInput
          labelText="Keep reports for"
          helperText="Days"
          bind:value={values.keep}
          {invalid}
          invalidText="Enter 1 to 365 days."
        />
      </Stack>
    </Form>
    <Button kind="tertiary" on:click={openReports}>Open reports</Button>
  </Stack>
{:else}
  <Stack gap={6}>
    <Text>Reports are kept for {saved.keep} days.</Text>
    <Button kind="tertiary" on:click={() => (page = "Settings")}>
      Back to settings
    </Button>
  </Stack>
{/if}

<UnsavedChangesPrompt
  store={unsaved}
  title={changes.length === 1
    ? "Save 1 change before you leave?"
    : `Save ${changes.length} changes before you leave?`}
  descriptionText="Changed: {changes.join(', ')}."
  {save}
/>
