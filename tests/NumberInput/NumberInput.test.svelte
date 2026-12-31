<script lang="ts">
  import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
  import type { ComponentProps } from "svelte";

  export let value: ComponentProps<NumberInput>["value"] = 0;
  export let step: ComponentProps<NumberInput>["step"] = 1;
  export let min: ComponentProps<NumberInput>["min"] = undefined;
  export let max: ComponentProps<NumberInput>["max"] = undefined;
  export let readonly = false;
  export let fluid = false;
  export let allowEmpty = false;
  export let allowDecimal = false;
  export let locale: ComponentProps<NumberInput>["locale"] = undefined;
  export let formatOptions: ComponentProps<NumberInput>["formatOptions"] =
    undefined;
  export let currency: ComponentProps<NumberInput>["currency"] = undefined;
  export let prefix = "";
  export let suffix = "";
  export let disabled = false;
  export let hideSteppers = false;
  export let disableWheel = false;
  export let scrubbable = false;
  export let selectTextOnFocus = false;
  export let stepStartValue: ComponentProps<NumberInput>["stepStartValue"] =
    undefined;
  export let validate: ComponentProps<NumberInput>["validate"] = undefined;
  export let invalid = false;
  export let invalidText = "";
  export let warn = false;
  export let warnText = "";
  export let helperText = "";
  export let labelText = "Clusters";
  export let translateWithId: ComponentProps<NumberInput>["translateWithId"] =
    undefined;
  export let id = "ccs-test";
  export let title: ComponentProps<NumberInput>["title"] = undefined;
  export let onchange: ((event: CustomEvent) => void) | undefined = undefined;
  export let oninput: ((event: CustomEvent) => void) | undefined = undefined;
  export let onkeydown: ((event: KeyboardEvent) => void) | undefined =
    undefined;
  export let onkeyup: ((event: KeyboardEvent) => void) | undefined = undefined;
  export let onfocus: ((event: FocusEvent) => void) | undefined = undefined;
  export let onblur: ((event: CustomEvent) => void) | undefined = undefined;
  export let onclickstepper: ((event: CustomEvent) => void) | undefined =
    undefined;
  export let onblurstepper: ((event: CustomEvent) => void) | undefined =
    undefined;
</script>

<NumberInput
  bind:value
  {step}
  {min}
  {max}
  {readonly}
  {fluid}
  {allowEmpty}
  {allowDecimal}
  {locale}
  {formatOptions}
  {currency}
  {prefix}
  {suffix}
  {disabled}
  {hideSteppers}
  {disableWheel}
  {scrubbable}
  {selectTextOnFocus}
  {stepStartValue}
  {validate}
  {invalid}
  {invalidText}
  {warn}
  {warnText}
  {helperText}
  {labelText}
  {translateWithId}
  {id}
  {title}
  on:change={(e) => onchange?.(e)}
  on:input={(e) => oninput?.(e)}
  on:keydown={(e) => onkeydown?.(e)}
  on:keyup={(e) => onkeyup?.(e)}
  on:focus={(e) => onfocus?.(e)}
  on:blur={(e) => onblur?.(e)}
  on:click:stepper={(e) => onclickstepper?.(e)}
  on:blur:stepper={(e) => onblurstepper?.(e)}
/>

<div data-testid="bound">{String(value)}</div>
