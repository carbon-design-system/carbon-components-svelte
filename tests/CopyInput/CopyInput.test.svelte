<script lang="ts">
  import CopyInput from "carbon-components-svelte/CopyInput/CopyInput.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "secret-token-123";
  export let type: ComponentProps<CopyInput>["type"] = "text";
  export let revealMode: ComponentProps<CopyInput>["revealMode"] = undefined;
  export let revealTimeout: ComponentProps<CopyInput>["revealTimeout"] =
    undefined;
  export let revealed: ComponentProps<CopyInput>["revealed"] = false;
  export let showValueText: ComponentProps<CopyInput>["showValueText"] =
    undefined;
  export let hideValueText: ComponentProps<CopyInput>["hideValueText"] =
    undefined;
  export let copyButtonVisibility: ComponentProps<CopyInput>["copyButtonVisibility"] =
    undefined;
  export let maskedValue: ComponentProps<CopyInput>["maskedValue"] = undefined;
  export let selectTextOnFocus: ComponentProps<CopyInput>["selectTextOnFocus"] =
    undefined;
  export let helperText = "";
  export let disabled = false;
  export let fluid = false;
  export let inline = false;
  export let copy: ComponentProps<CopyInput>["copy"] = undefined;
  export let dir: "ltr" | "rtl" | "auto" | undefined = undefined;
  export let onCopy = () => {};
  export let onCopyError = (_detail: { error: unknown }) => {};
  export let onMouseEnterCopyButton = (_event: MouseEvent) => {};
  export let onMouseLeaveCopyButton = (_event: MouseEvent) => {};
</script>

<CopyInput
  {value}
  {type}
  {revealMode}
  {revealTimeout}
  bind:revealed
  {showValueText}
  {hideValueText}
  {copyButtonVisibility}
  {maskedValue}
  {selectTextOnFocus}
  labelText="API token"
  {helperText}
  {disabled}
  {fluid}
  {inline}
  {copy}
  {dir}
  on:copy={() => onCopy()}
  on:copy:error={(event) => onCopyError(event.detail)}
  on:mouseenter:copy-button={(event) => onMouseEnterCopyButton(event.detail)}
  on:mouseleave:copy-button={(event) => onMouseLeaveCopyButton(event.detail)}
/>
<p>Revealed: {revealed}</p>
