<script>
  import {
    Box,
    ConditionBuilder,
    defineConditionFields,
  } from "carbon-components-svelte";

  // `?width=375` sets the width of the box around it, `?types` shows a field
  // of every type, and `?readonly` and `?disabled` set those states.
  // `?locale` and `?noteWidth` set the props.
  const query = new URLSearchParams(location.search);
  const width = query.get("width");
  const locale = query.get("locale") ?? undefined;
  const noteWidth = query.get("noteWidth") ?? undefined;
  const isNarrow = Number(width ?? 688) < 576;

  const fields = defineConditionFields([
    { id: "amount", text: "Amount", type: "number", unit: "€", min: 0 },
    {
      id: "known",
      text: "Known for",
      type: "number",
      unit: (days) => (days === 1 ? "day" : "days"),
      operators: ["lte", "gte"],
      min: 0,
    },
    {
      id: "name",
      text: "Name check",
      type: "select",
      items: ["Match", "Close match", "No match", "Not checked"],
    },
    { id: "device", text: "Device", type: "select", items: ["Known", "New"] },
    {
      id: "bank",
      text: "Bank in",
      type: "select",
      items: ["Germany", "Austria", "Lithuania", "Poland", "Türkiye"],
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
    { id: "time", text: "Time", type: "timeRange" },
    { id: "opened", text: "Account opened", type: "date" },
  ]);

  const rule = {
    match: "all",
    items: [
      { field: "amount", operator: "gte", value: 3000 },
      { field: "known", operator: "lte", value: 2 },
      {
        match: "any",
        items: [
          {
            field: "name",
            operator: "in",
            value: ["Close match", "No match"],
          },
          { field: "device", operator: "in", value: ["New"] },
          {
            field: "bank",
            operator: "in",
            value: ["Lithuania", "Türkiye"],
          },
        ],
      },
    ],
  };

  const everyType = {
    match: "any",
    items: [
      { field: "customer", operator: "eq", value: "private" },
      { field: "time", operator: "between", value: ["22:00", "06:00"] },
      { field: "opened", operator: "gte", value: "2026-12-01" },
      { field: "amount", operator: "lte", value: null },
      { field: "gone", operator: "in", value: ["Berlin", "Bonn"] },
    ],
  };

  /** @type {import("carbon-components-svelte/ConditionBuilder/condition-model").ConditionGroup} */
  let value = /** @type {any} */ (query.has("types") ? everyType : rule);

  /** @type {Record<string, [was: string, held: string]>} */
  const notes = {
    "0": ["€5,000", "1,046"],
    "1": ["7 days", "273"],
    "2,0": ["No match", "48"],
    "2,1": ["–", "81"],
    "2,2": ["", "92"],
  };
</script>

<main>
  <Box maxWidth={width ? `${width}px` : "43rem"}>
    <ConditionBuilder
      labelText="Hold a payment with"
      {fields}
      bind:value
      {locale}
      {noteWidth}
      readonly={query.has("readonly")}
      disabled={query.has("disabled")}
    >
      <svelte:fragment slot="noteHeader">
        <span class="note"><span>Version 6</span><span>Without it</span></span>
      </svelte:fragment>
      <svelte:fragment slot="note" let:path>
        {@const [was, held] = notes[path.join()] ?? ["", ""]}
        {#if isNarrow}
          {#if was}<span>Version 6: <bdi>{was}</bdi></span>{/if}
        {:else}
          <span class="note"><bdi>{was}</bdi><span>{held}</span></span>
        {/if}
      </svelte:fragment>
    </ConditionBuilder>
  </Box>
  <pre id="value" hidden>{JSON.stringify(value)}</pre>
</main>

<style>
  .note {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
  }
</style>
