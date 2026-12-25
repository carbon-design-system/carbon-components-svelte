<script lang="ts">
  import Form from "carbon-components-svelte/Form/Form.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import UnsavedChangesPrompt from "carbon-components-svelte/UnsavedChanges/UnsavedChangesPrompt.svelte";
  import { trackUnsavedChanges } from "carbon-components-svelte/UnsavedChanges/track-unsaved-changes.js";
  import type { UnsavedChangesStore } from "carbon-components-svelte/UnsavedChanges/unsaved-changes.js";

  export let store: UnsavedChangesStore;
  export let save: (() => boolean | Promise<boolean>) | undefined = undefined;
  export let onError: (error: unknown) => void = () => {};
  /** Marks "Owner" and "Region" invalid once `save` has run. */
  export let invalidAfterSave = false;

  let invalid = false;

  function run() {
    const result = save?.() ?? false;
    invalid = invalidAfterSave;
    return result;
  }
</script>

<input aria-label="Other" aria-invalid="true" />
<Form actions={[[trackUnsavedChanges, { store }]]}>
  <TextInput labelText="Name" />
  <TextInput labelText="Owner" {invalid} invalidText="Enter an owner." />
  <TextInput labelText="Region" {invalid} invalidText="Enter a region." />
</Form>

<UnsavedChangesPrompt
  {store}
  save={save && run}
  on:save:error={(event) => onError(event.detail.error)}
/>
