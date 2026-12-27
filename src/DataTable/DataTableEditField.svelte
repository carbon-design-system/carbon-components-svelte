<script>
  /**
   * The field of an `editable` column.
   * @event {string | number | null} set
   */

  /** @type {"text" | "number"} */
  export let kind = "text";

  /** @type {any} */
  export let value = null;

  /** @type {string | undefined} */
  export let locale = undefined;

  /**
   * How the column writes its numbers.
   * @type {Intl.NumberFormatOptions | undefined}
   */
  export let format = undefined;

  /** @type {"xs" | "sm" | "md" | "lg"} */
  export let size = "lg";

  export let labelText = "";
  export let invalid = false;

  /** @type {string | undefined} */
  export let describedBy = undefined;

  import { createEventDispatcher } from "svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import TextInput from "../TextInput/TextInput.svelte";

  const dispatch = createEventDispatcher();

  // A field with "1.2M" would read back 1.2.
  $: isRounded =
    format?.notation !== undefined && format.notation !== "standard";
</script>

{#if kind === "number"}
  <NumberInput
    hideLabel
    hideSteppers
    allowEmpty
    {labelText}
    {size}
    {value}
    {invalid}
    locale={locale ?? new Intl.NumberFormat().resolvedOptions().locale}
    formatOptions={isRounded ? undefined : format}
    aria-describedby={describedBy}
    on:input={({ detail }) => dispatch("set", detail)}
    on:change={({ detail }) => dispatch("set", detail)}
  />
{:else}
  <TextInput
    hideLabel
    {labelText}
    {size}
    value={value ?? ""}
    {invalid}
    autocomplete="off"
    aria-describedby={describedBy}
    on:input={({ detail }) => dispatch("set", detail)}
  />
{/if}
