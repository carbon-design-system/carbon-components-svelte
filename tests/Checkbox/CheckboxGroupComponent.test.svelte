<svelte:options accessors />

<script lang="ts">
  import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";
  import CheckboxGroup from "carbon-components-svelte/Checkbox/CheckboxGroup.svelte";
  import type { ComponentProps } from "svelte";

  export let selected: ComponentProps<CheckboxGroup>["selected"] = [];
  export let disabled: ComponentProps<CheckboxGroup>["disabled"] = false;
  export let required: ComponentProps<CheckboxGroup>["required"] = undefined;
  export let name: ComponentProps<CheckboxGroup>["name"] = undefined;
  export let helperText: ComponentProps<CheckboxGroup>["helperText"] = "";
  export let invalid: ComponentProps<CheckboxGroup>["invalid"] = false;
  export let invalidText: ComponentProps<CheckboxGroup>["invalidText"] = "";
  export let warn: ComponentProps<CheckboxGroup>["warn"] = false;
  export let warnText: ComponentProps<CheckboxGroup>["warnText"] = "";
  export let id: ComponentProps<CheckboxGroup>["id"] = undefined;
  export let customClass = "";
  export let onCheck: (value: string, checked: boolean) => void = () => {};
</script>

<CheckboxGroup
  bind:selected
  {disabled}
  {required}
  {name}
  {id}
  {helperText}
  {invalid}
  {invalidText}
  {warn}
  {warnText}
  class={customClass}
>
  <Checkbox
    value="1"
    labelText="Option 1"
    on:check={(e) => onCheck("1", e.detail)}
  />
  <Checkbox
    value="2"
    labelText="Option 2"
    on:check={(e) => onCheck("2", e.detail)}
  />
  <Checkbox
    value="3"
    labelText="Option 3"
    on:check={(e) => onCheck("3", e.detail)}
  />
</CheckboxGroup>
