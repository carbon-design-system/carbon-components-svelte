<script>
  import {
    CodeSnippet,
    ConditionBuilder,
    defineConditionFields,
    Stack,
  } from "carbon-components-svelte";

  const fields = defineConditionFields([
    { id: "amount", text: "Amount", type: "number", unit: "€", min: 0 },
    { id: "known", text: "Known for", type: "number", unit: "days", min: 0 },
    {
      id: "name",
      text: "Name check",
      type: "select",
      items: ["Match", "Close match", "No match", "Not checked"],
    },
    { id: "device", text: "Device", type: "select", items: ["Known", "New"] },
  ]);

  /** @type {import("carbon-components-svelte/src/ConditionBuilder/ConditionBuilder.svelte").ConditionGroup} */
  let value = {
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
</script>

<Stack gap={6}>
  <ConditionBuilder labelText="Hold a payment with" {fields} bind:value />
  <CodeSnippet type="multi" code={JSON.stringify(value, null, 2)} />
</Stack>
