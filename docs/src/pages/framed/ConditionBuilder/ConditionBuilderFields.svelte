<script>
  import {
    ConditionBuilder,
    defineConditionFields,
  } from "carbon-components-svelte";

  const fields = defineConditionFields([
    {
      id: "opened",
      text: "Account opened",
      type: "date",
      max: "2026-12-31",
    },
    { id: "time", text: "Time", type: "timeRange" },
    {
      id: "attempts",
      text: "Attempts in an hour",
      type: "number",
      unit: (count) => (count === 1 ? "attempt" : "attempts"),
      defaultValue: 3,
      min: 1,
    },
    {
      id: "customer",
      text: "Customer",
      type: "select",
      operators: ["eq", "neq"],
      items: [
        { id: "private", text: "Private" },
        { id: "business", text: "Business" },
      ],
    },
    {
      id: "bank",
      text: "Bank in",
      type: "select",
      items: ["Germany", "Austria", "Lithuania", "Poland", "Türkiye"],
    },
  ]);

  /** @type {import("carbon-components-svelte/src/ConditionBuilder/ConditionBuilder.svelte").ConditionGroup} */
  let value = {
    match: "any",
    items: [
      { field: "opened", operator: "gte", value: "2026-12-01" },
      { field: "time", operator: "between", value: ["22:00", "06:00"] },
      { field: "attempts", operator: "gte", value: 3 },
      { field: "customer", operator: "eq", value: "business" },
      { field: "bank", operator: "notIn", value: ["Germany", "Austria"] },
    ],
  };
</script>

<ConditionBuilder labelText="Send an alert for" {fields} bind:value />
