<script lang="ts">
  import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
  import type { ComponentProps } from "svelte";

  export let value: ComponentProps<PasswordInput>["value"] = "";
  export let type: ComponentProps<PasswordInput>["type"] = "password";
  export let placeholder = "";
  export let hidePasswordLabel = "Hide password";
  export let showPasswordLabel = "Show password";
  export let disabled = false;
  export let helperText = "";
  export let labelText = "";
  export let hideLabel = false;
  export let invalid = false;
  export let invalidText = "";
  export let warn = false;
  export let inline = false;
  export let readonly = false;
  export let fluid = false;
  export let portalTooltip: ComponentProps<PasswordInput>["portalTooltip"] =
    undefined;
  export let onFocus: () => void = () => {};
  export let onBlur: () => void = () => {};
  export let onInput: (event: Event) => void = () => {};
  export let onChange: (event: Event) => void = () => {};
</script>

<PasswordInput
  bind:value
  bind:type
  {placeholder}
  {hidePasswordLabel}
  {showPasswordLabel}
  {disabled}
  {helperText}
  {labelText}
  {hideLabel}
  {invalid}
  {invalidText}
  {warn}
  {inline}
  {readonly}
  {fluid}
  {portalTooltip}
  on:input={onInput}
  on:change={onChange}
  on:focus={onFocus}
  on:blur={onBlur}
/>

<div data-testid="bound">{value}</div>
<div data-testid="bound-type">{type}</div>
