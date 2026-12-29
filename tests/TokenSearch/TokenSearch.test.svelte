<script lang="ts">
  import ActionBar from "carbon-components-svelte/ActionBar/ActionBar.svelte";
  import ActionBarItem from "carbon-components-svelte/ActionBar/ActionBarItem.svelte";
  import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
  import { defineFacets } from "carbon-components-svelte/FilterPanel/filter-model.js";
  import TokenSearch from "carbon-components-svelte/TokenSearch/TokenSearch.svelte";

  export let value = "";
  export let filters: ReadonlyArray<DataTableFilter> = [];
  export let query = "";
  export let resultCount: number | undefined = undefined;
  export let props = {};
  export let flush = false;
  export let onchange: (detail: unknown) => void = () => {};
  export let onsearch: (text: string) => void = () => {};
  export let onclear: () => void = () => {};

  const facets = defineFacets([
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [
        { value: "s", label: "Settled" },
        { value: "h", label: "Held" },
        { value: "p", label: "In progress" },
      ],
    },
    { key: "amount", label: "Amount", type: "number" },
    { key: "due", label: "Due", type: "date" },
  ]);
</script>

<TokenSearch
  labelText="Search payments"
  {facets}
  counts={{ status: { s: 1200, h: 4 } }}
  {resultCount}
  bind:value
  bind:filters
  bind:query
  {...props}
  on:change={({ detail }) => onchange(detail)}
  on:search={({ detail }) => onsearch(detail)}
  on:clear={() => onclear()}
/>
{#if flush}
  <ActionBar flush labelText="Payments">
    <ActionBarItem grow>
      <TokenSearch labelText="In a bar" {facets} bind:value />
    </ActionBarItem>
  </ActionBar>
{/if}
<button type="button" on:click={() => (filters = [])}>Clear all</button>
<button
  type="button"
  on:click={() =>
    (filters = [
      { key: "status", op: "eq", values: ["h"] },
      { key: "other", op: "eq", values: [1] },
    ])}>Held only</button
>
<output>{JSON.stringify({ value, filters, query })}</output>
