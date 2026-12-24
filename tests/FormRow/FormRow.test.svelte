<script lang="ts">
  import FormRow from "carbon-components-svelte/FormRow/FormRow.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  export let columns: ComponentProps<FormRow>["columns"] = undefined;
</script>

<FormRow {columns} data-testid="row">
  <TextInput labelText="City" />
  <TextInput labelText="ZIP code" />
</FormRow>
