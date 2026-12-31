<script lang="ts">
  import {
    Button,
    CidrInput,
    DatePicker,
    DatePickerInput,
    NumberInput,
    NumberRangeInput,
    TimePicker,
  } from "carbon-components-svelte";

  const FIELDS = [
    "NumberInput",
    "NumberRangeInput",
    "CidrInput",
    "TimePicker",
    "DatePicker",
    "DatePicker with readBack",
  ] as const;

  let saves = 0;
</script>

{#each FIELDS as field (field)}
  <form data-testid={field} style="inline-size: 20rem" on:submit|preventDefault>
    {#if field === "NumberInput"}
      <NumberInput
        labelText="Field"
        locale="en-US"
        invalidText="Enter a number"
      />
    {:else if field === "NumberRangeInput"}
      <NumberRangeInput
        labelText="Range"
        maxLabelText="Field"
        value={[200, null]}
      />
    {:else if field === "CidrInput"}
      <CidrInput labelText="Field" />
    {:else if field === "TimePicker"}
      <TimePicker labelText="Field" parse />
    {:else}
      <DatePicker
        datePickerType="single"
        readBack={field === "DatePicker" ? "none" : "always"}
      >
        <DatePickerInput labelText="Field" />
      </DatePicker>
    {/if}
    <Button size="small" on:click={() => (saves += 1)}>Save</Button>
  </form>
{/each}

<output>{saves}</output>
