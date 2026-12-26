<script lang="ts">
  import {
    Search,
    Stack,
    TextInput,
    TokenSearch,
  } from "carbon-components-svelte";

  let value = "";
  let valueExpandable = "";
  let expanded = false;

  const inStack = new URLSearchParams(location.search).has("stack");
  const facets = [
    {
      key: "state",
      label: "Status",
      type: "radio" as const,
      options: [{ value: "booked", label: "Booked" }],
    },
  ];
</script>

{#if inStack}
  <Stack gap={7} data-testid="stack">
    <TextInput labelText="Customer" helperText="As on the invoice" />
    <Search labelText="Payments" helperText="Name or number" />
    <Search labelText="Invoices" invalid invalidText="Enter eight digits" />
    <TokenSearch {facets} value="state:booked" labelText="Bookings" />
    <Search labelText="Suppliers" />
    <TextInput labelText="Note" />
  </Stack>
{:else}
  <Search
    data-testid="search-query"
    labelText="Search"
    placeholder="Search..."
    bind:value
  />

  <Search
    data-testid="search-expandable"
    labelText="Expandable search"
    placeholder="Search..."
    expandable={true}
    bind:expanded
    bind:value={valueExpandable}
  />
  <div data-testid="sticky-shortcut" style="position: sticky; top: 0">
    <Search labelText="Sticky search" shortcut="/" />
  </div>
  <div style="height: 200vh"></div>
  <div data-testid="variants" style="width: 20rem">
    {#each ["default", "fill", "ghost"] as const as variant (variant)}
      <div data-variant={variant}>
        <Search
          size="sm"
          {variant}
          labelText="Search {variant}"
          closeButtonLabelText="Clear {variant}"
        />
      </div>
    {/each}
    <div data-variant="ghost-value">
      <Search
        size="sm"
        variant="ghost"
        value="arrow"
        labelText="Search ghost with a value"
        closeButtonLabelText="Clear ghost with a value"
      />
    </div>
  </div>
{/if}
