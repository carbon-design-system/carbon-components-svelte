<script>
  import {
    ListItem,
    OrderedList,
    Search,
    SearchMatches,
    Stack,
  } from "carbon-components-svelte";

  const steps = [
    "Page the on-call engineer and open an incident.",
    "Pause the payment queue. New payments wait, none are lost.",
    "Point the ledger at the replica in the other region.",
    "Wait until the queue reports no payment in flight.",
    "Resume the queue and watch the settlement time.",
    "Close the incident once 100 payments have settled.",
  ];

  let field;
  let value = "queue";
  let position = 1;

  $: query = value.trim().toLowerCase();
  $: matches = query
    ? steps.flatMap((step, index) =>
        step.toLowerCase().includes(query) ? [index] : [],
      )
    : [];
  $: current = matches[position - 1];

  function parts(step, text) {
    const start = step.toLowerCase().indexOf(text);
    const end = start + text.length;
    return [step.slice(0, start), step.slice(start, end), step.slice(end)];
  }
</script>

<Stack gap={5}>
  <div class="search">
    <Search
      labelText="Search in the steps"
      placeholder="Search in the steps"
      bind:ref={field}
      bind:value
      on:input={() => (position = 1)}
    />
    <SearchMatches
      {field}
      count={query ? matches.length : undefined}
      {position}
      on:previous={() =>
        (position = position > 1 ? position - 1 : matches.length)}
      on:next={() => (position = position < matches.length ? position + 1 : 1)}
    />
  </div>
  <OrderedList>
    {#each steps as step, index (step)}
      <ListItem>
        {#if matches.includes(index)}
          {@const [before, match, after] = parts(step, query)}
          {before}<mark class:current={index === current}>{match}</mark>{after}
        {:else}
          {step}
        {/if}
      </ListItem>
    {/each}
  </OrderedList>
</Stack>

<style>
  .search {
    display: flex;
  }

  mark {
    background: var(--cds-highlight);
    color: var(--cds-text-primary);
  }

  .current {
    background: var(--cds-background-inverse);
    color: var(--cds-text-inverse);
  }
</style>
