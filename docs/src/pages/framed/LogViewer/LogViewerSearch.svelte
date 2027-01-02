<script>
  import {
    Checkbox,
    Dropdown,
    LogViewer,
    Search,
    SearchMatches,
  } from "carbon-components-svelte";

  const calls = [
    "POST /v1/payments 201 in 118 ms",
    "GET /v1/payments/pay_7731 200 in 21 ms",
    "GET /v1/accounts/acc_2041 200 in 34 ms",
    "GET /healthz 200 in 2 ms",
  ];

  function eventAt(index) {
    if (index % 97 === 60) {
      return {
        level: "error",
        source: "ledger-writer",
        text: `could not post batch=${88000 + index}: connection refused
    at TCPConnectWrap.afterConnect (node:net:1606:16)
    at Pool.connect (pool.ts:41:11)
    at postBatch (batch.ts:118:22)`,
      };
    }
    if (index % 41 === 7) {
      return {
        level: "warn",
        source: "ledger-writer",
        text: "pool size=20 idle=0 waiting=14",
      };
    }
    return {
      level: index % 11 === 4 ? "debug" : "info",
      source: "payments-api",
      text: calls[index % calls.length],
    };
  }

  const items = Array.from({ length: 900 }, (_, index) => ({
    ...eventAt(index),
    time: Date.UTC(2026, 11, 3, 9, 46) + index * 437,
  }));

  let log;
  let field;
  let searchText = "refused";
  let matchesOnly = false;
  let minLevel = "debug";
  let matches = [];
  let currentMatch = null;
  let levelCounts = { error: 0, warn: 0, info: 0, debug: 0 };

  const count = (number, one, many) =>
    `${number.toLocaleString("en-US")} ${number === 1 ? one : many}`;

  $: ({ error, warn } = levelCounts);
  $: levels = [
    { id: "debug", text: `All ${count(items.length, "entry", "entries")}` },
    {
      id: "warn",
      text:
        error + warn > 0
          ? `${error + warn} warnings and errors`
          : "No warnings or errors",
    },
    {
      id: "error",
      text: error > 0 ? count(error, "error", "errors") : "No errors",
    },
  ];
</script>

<div class="toolbar">
  <div class="field">
    <Search
      labelText="Search in the log"
      placeholder="Search in the log"
      bind:ref={field}
      bind:value={searchText}
    />
    <SearchMatches
      {field}
      count={searchText.trim() ? matches.length : undefined}
      position={matches.indexOf(currentMatch) + 1}
      on:previous={() => log.previousMatch()}
      on:next={() => log.nextMatch()}
    />
  </div>
  <div class="only">
    <Checkbox
      labelText="Only matches"
      disabled={!searchText.trim()}
      bind:checked={matchesOnly}
    />
  </div>
  <div class="levels">
    <Dropdown
      hideLabel
      labelText="Level"
      items={levels}
      bind:selectedId={minLevel}
    />
  </div>
</div>
<LogViewer
  bind:this={log}
  labelText="Payments, all services"
  followEnd={false}
  {items}
  {minLevel}
  {searchText}
  {matchesOnly}
  bind:matches
  bind:currentMatch
  bind:levelCounts
  emptyText={searchText.trim() && matchesOnly
    ? `Nothing with “${searchText}”`
    : levels.find((level) => level.id === minLevel)?.text}
/>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    border-block-end: 1px solid var(--cds-border-subtle);
  }

  .field {
    display: flex;
    flex: 1 1 24rem;
  }

  .only {
    /* The checkbox without the gap below it, to center it. */
    block-size: 1.25rem;
  }

  .levels {
    flex: 0 1 15rem;
  }

  @media (max-width: 48rem) {
    .field,
    .levels {
      flex-basis: 100%;
    }
  }
</style>
