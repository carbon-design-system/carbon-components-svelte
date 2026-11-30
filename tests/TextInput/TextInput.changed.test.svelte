<script lang="ts">
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  export let changed = true;
  export let originalText: ComponentProps<TextInput>["originalText"] = "Austin";
  export let changedText: ComponentProps<TextInput>["changedText"] = undefined;
  export let helperText = "";
  export let warn = false;
  export let disabled = false;
</script>

<TextInput
  id="city"
  labelText="City"
  value="Boston"
  warnText="Not a billing city"
  {changed}
  {originalText}
  {helperText}
  {warn}
  {disabled}
  {...changedText ? { changedText } : {}}
/>
