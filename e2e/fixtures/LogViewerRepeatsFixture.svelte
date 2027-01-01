<script lang="ts">
  import { LogViewer, queryParam } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const START = Date.UTC(2026, 11, 3, 9, 46, 58, 120);

  const REFUSED = "connection refused by ledger-db-2.internal:5432";
  const EVENTS: [times: number, level: string, source: string, text: string][] =
    [
      [1, "info", "payments-api", "POST /v1/payments 201 in 118 ms"],
      [12, "error", "ledger-writer", REFUSED],
      [1, "info", "payments-api", "GET /v1/payments/pay_7731 200 in 21 ms"],
      [2, "warn", "ledger-writer", "pool size=20 idle=0 waiting=14"],
      [104, "debug", "scheduler", "nothing to do"],
      [
        3,
        "error",
        "ledger-writer",
        `could not post batch=88214\n    at Pool.connect (pool.ts:41:11)`,
      ],
      [1, "info", "ledger-writer", "posted batch=88214 entries=412"],
    ];

  let count = 0;
  const toItem = ([, level, source, text]: (typeof EVENTS)[number]) => {
    count++;
    return {
      ...(params.has("plain") ? {} : { id: count, number: count }),
      time: START + count * 437,
      level,
      source,
      text,
    };
  };
  let items = EVENTS.flatMap((event) =>
    Array.from({ length: event[0] }, () => toItem(event)),
  );
  const collapseRepeats = !params.has("all");
  const searchText = params.get("search") ?? "";
  let matches: ReadonlyArray<(typeof items)[number]> = [];
  let currentMatch: (typeof items)[number] | null = null;
  let selectedItems: typeof matches = [];
  const selection = queryParam("line", {
    defaultValue: null,
    parse(raw) {
      const [from, to = from] = raw.split("-");
      return { from: Number(from), to: Number(to) };
    },
    serialize: ({ from, to }) => `${from}-${to}`,
  });

  function append(index: number) {
    items = [...items, toItem(EVENTS[index])];
  }
</script>

<div>
  <button type="button" on:click={() => append(6)}>Append equal</button>
  <button type="button" on:click={() => append(0)}>Append other</button>
  <button type="button" on:click={() => (currentMatch = items[5])}>
    Go to 6
  </button>
  <output data-testid="selection"
    >{$selection ? `${$selection.from}-${$selection.to}` : "none"}, {selectedItems.length}</output
  >
  <output data-testid="match"
    >{currentMatch ? items.indexOf(currentMatch) + 1 : "none"} of {matches.length}</output
  >
</div>
<LogViewer
  labelText="Payments"
  height="20rem"
  followEnd={params.has("live")}
  wrapText={params.has("wrap")}
  {items}
  {collapseRepeats}
  {searchText}
  bind:matches
  bind:currentMatch
  bind:selection={$selection}
  bind:selectedItems
/>
