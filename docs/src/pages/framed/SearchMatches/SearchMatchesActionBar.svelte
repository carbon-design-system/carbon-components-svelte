<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarItem,
    Box,
    LogViewer,
    Search,
    SearchMatches,
  } from "carbon-components-svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";

  const lines = [
    "POST /v1/payments 201 in 118 ms",
    "GET /v1/payments/pay_7731 200 in 21 ms",
    "could not post batch: connection refused",
    "GET /v1/accounts/acc_2041 200 in 34 ms",
    "retry batch: connection refused",
    "retry batch: posted in 402 ms",
  ];
  const items = Array.from({ length: 60 }, (_, index) => ({
    text: lines[index % lines.length],
    time: Date.UTC(2026, 11, 3, 9, 46) + index * 437,
  }));

  let log;
  let field;
  let searchText = "refused";
  let matches = [];
  let currentMatch = null;
</script>

<Box border="subtle">
  <ActionBar flush labelText="Log">
    <ActionBarItem grow minWidth="8rem">
      <Search
        labelText="Search in the log"
        placeholder="Search in the log"
        bind:ref={field}
        bind:value={searchText}
      />
    </ActionBarItem>
    <SearchMatches
      {field}
      count={searchText.trim() ? matches.length : undefined}
      position={matches.indexOf(currentMatch) + 1}
      on:previous={() => log.previousMatch()}
      on:next={() => log.nextMatch()}
    />
    <ActionBarButton labelText="Download" icon={Download} />
  </ActionBar>
  <LogViewer
    bind:this={log}
    labelText="Payments"
    height="15rem"
    {items}
    {searchText}
    bind:matches
    bind:currentMatch
  />
</Box>
