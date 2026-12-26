<script lang="ts">
  import ConditionBuilder from "carbon-components-svelte/ConditionBuilder/ConditionBuilder.svelte";
  import {
    type ConditionGroup,
    defineConditionFields,
  } from "carbon-components-svelte/ConditionBuilder/condition-model";
  import type { ComponentProps } from "svelte";

  export let value: ConditionGroup = {
    match: "all",
    items: [
      { field: "amount", operator: "gte", value: 3000 },
      { field: "known", operator: "lte", value: 2 },
      {
        match: "any",
        items: [
          { field: "name", operator: "in", value: ["Close match", "No match"] },
          { field: "device", operator: "in", value: ["New"] },
        ],
      },
    ],
  };
  export let props: Partial<ComponentProps<ConditionBuilder>> = {};
  export let onChange: (value: ConditionGroup) => void = () => {};

  const fields = defineConditionFields([
    { id: "amount", text: "Amount", type: "number", unit: "€" },
    { id: "known", text: "Known for", type: "number", unit: "days" },
    {
      id: "name",
      text: "Name check",
      type: "select",
      items: ["Match", "Close match", "No match"],
    },
    { id: "device", text: "Device", type: "select", items: ["Known", "New"] },
    { id: "opened", text: "Account opened", type: "date" },
    { id: "time", text: "Time", type: "timeRange" },
  ]);
</script>

<ConditionBuilder
  labelText="Hold a payment with"
  {fields}
  bind:value
  {...props}
  on:change={({ detail }) => onChange(detail.value)}
>
  <svelte:fragment slot="note" let:condition let:path>
    {condition.field} at {path.join()}
  </svelte:fragment>
</ConditionBuilder>
