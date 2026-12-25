<script>
  import {
    Button,
    createUnsavedChanges,
    Form,
    NumberInput,
    Stack,
    TextInput,
    trackUnsavedChanges,
    UnsavedChangesPrompt,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const theme = params.get("theme");
  if (theme) document.documentElement.setAttribute("theme", theme);
  /** `?ask=discard` is the prompt without `save`. */
  const discardOnly = params.get("ask") === "discard";

  const unsaved = createUnsavedChanges({ beforeUnload: false });

  let timeZone = "Europe/Berlin";
  let keep = 90;
  let invalid = false;
  let page = "Settings";

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 300));
    invalid = keep > 365;
    return !invalid;
  }

  async function leave() {
    if (await unsaved.guard()) page = "Reports";
  }
</script>

<Stack gap={6}>
  <h1>{page}</h1>
  {#if page === "Settings"}
    <Form actions={[[trackUnsavedChanges, { store: unsaved }]]}>
      <Stack gap={6}>
        <TextInput labelText="Time zone" bind:value={timeZone} />
        <NumberInput
          labelText="Keep reports for"
          helperText="Days"
          bind:value={keep}
          {invalid}
          invalidText="Enter 1 to 365 days."
        />
      </Stack>
    </Form>
    <Button kind="tertiary" on:click={leave}>Open reports</Button>
  {/if}
</Stack>

{#if discardOnly}
  <UnsavedChangesPrompt store={unsaved} />
{:else}
  <UnsavedChangesPrompt
    store={unsaved}
    title="Save 2 changes before you leave?"
    descriptionText="Time zone and Keep reports for are changed."
    {save}
  />
{/if}
