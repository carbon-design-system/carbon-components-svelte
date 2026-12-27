<svelte:options accessors />

<script lang="ts">
  import InlineEdit from "carbon-components-svelte/InlineEdit/InlineEdit.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "default";
  export let invalid = false;
  export let invalidText = "This field is required";
  export let disabled = false;
  export let readonly = false;
  export let readonlyLabel: ComponentProps<InlineEdit>["readonlyLabel"] =
    undefined;
  export let readonlyToggletipText: ComponentProps<InlineEdit>["readonlyToggletipText"] =
    undefined;
  export let selectTextOnFocus = false;
</script>

<InlineEdit
  bind:value
  labelText="test label"
  editLabel="Edit"
  saveLabel="Save"
  cancelLabel="Cancel"
  {invalid}
  {invalidText}
  {disabled}
  {readonly}
  {readonlyLabel}
  {readonlyToggletipText}
  {selectTextOnFocus}
  on:save={() => console.log("save")}
  on:cancel={() => console.log("cancel")}
/>
