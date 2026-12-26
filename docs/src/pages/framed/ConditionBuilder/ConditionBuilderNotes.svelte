<script>
  import {
    ConditionBuilder,
    defineConditionFields,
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

  const heldWithout = { "0": 1046, "1": 273, "2,0": 48, "2,1": 81 };
</script>

<ConditionBuilder
  labelText="Hold a payment with"
  {fields}
  bind:value
  noteWidth="7rem"
>
  <span slot="noteHeader">Held without it</span>
  <svelte:fragment slot="note" let:path>
    {heldWithout[path.join()]?.toLocaleString("en-US") ?? "–"}
  </svelte:fragment>
</ConditionBuilder>
