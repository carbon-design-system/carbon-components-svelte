<script lang="ts">
  import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";
  import Form from "carbon-components-svelte/Form/Form.svelte";
  import RadioButton from "carbon-components-svelte/RadioButton/RadioButton.svelte";
  import RadioButtonGroup from "carbon-components-svelte/RadioButtonGroup/RadioButtonGroup.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import { trackUnsavedChanges } from "carbon-components-svelte/UnsavedChanges/track-unsaved-changes.js";
  import type { UnsavedChangesStore } from "carbon-components-svelte/UnsavedChanges/unsaved-changes.js";

  export let store: UnsavedChangesStore;
  export let showExtra = false;

  let name = "Ada";
  let agree = false;
  let plan = "free";
  let extra = "";
</script>

<Form data-testid="form" actions={[[trackUnsavedChanges, { store }]]}>
  <!-- No `name`: `FormData` would skip every control here. -->
  <TextInput labelText="Name" bind:value={name} />
  <Checkbox labelText="Agree" bind:checked={agree} />
  <RadioButtonGroup legendText="Plan" bind:selected={plan}>
    <RadioButton labelText="Free" value="free" />
    <RadioButton labelText="Pro" value="pro" />
  </RadioButtonGroup>
  {#if showExtra}
    <TextInput labelText="Extra" bind:value={extra} />
  {/if}
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</Form>
