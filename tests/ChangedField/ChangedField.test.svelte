<script lang="ts">
  import ChangedField from "carbon-components-svelte/ChangedField/ChangedField.svelte";
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import RadioButton from "carbon-components-svelte/RadioButton/RadioButton.svelte";
  import RadioButtonGroup from "carbon-components-svelte/RadioButtonGroup/RadioButtonGroup.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  export let saved = "Billing Europe";
  export let value = "Billing EMEA";
  export let config: Partial<ComponentProps<ChangedField>> = {};
  export let kind: "text" | "radio" | "date" = "text";
</script>

<ChangedField
  changed={value !== saved}
  savedText={saved}
  labelText="Name"
  {...config}
  on:undo={() => (value = saved)}
>
  {#if kind === "radio"}
    <RadioButtonGroup legendText="Format" bind:selected={value}>
      <RadioButton labelText="CSV" value="csv" />
      <RadioButton labelText="PDF" value="pdf" />
    </RadioButtonGroup>
  {:else if kind === "date"}
    <DatePicker datePickerType="single" bind:value>
      <DatePickerInput labelText="Name" />
    </DatePicker>
  {:else}
    <TextInput labelText="Name" bind:value />
  {/if}
</ChangedField>
