<script>
  import {
    announce,
    Button,
    DataTable,
    Tag,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import Pause from "carbon-icons-svelte/lib/Pause.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import { onMount } from "svelte";

  /**
   * Rows that change while people read them. Values show at most once per
   * `every` milliseconds. New rows wait, and the order holds, until `show()`.
   */
  function createLiveRows(initial, { every, compare: firstCompare, onChange }) {
    let compare = firstCompare;
    let shown = [...initial];
    let waiting = [];
    let changes = new Map();
    let timer;
    let paused = false;

    function read() {
      return {
        rows: shown,
        waiting: waiting.length,
        // Whether a sort would move a row now.
        stale: shown.some((row, i) => i > 0 && compare(shown[i - 1], row) > 0),
        paused,
      };
    }

    function flush() {
      timer = undefined;
      const apply = (row) =>
        changes.has(row.id) ? { ...row, ...changes.get(row.id) } : row;
      shown = shown.map(apply);
      waiting = waiting.map(apply);
      changes = new Map();
      onChange(read());
    }

    function schedule() {
      if (!timer && !paused) timer = setTimeout(flush, every);
    }

    return {
      read,
      change(id, values) {
        changes.set(id, { ...changes.get(id), ...values });
        schedule();
      },
      arrive(row) {
        waiting.push(row);
        schedule();
      },
      // Lets the waiting rows in, sorts, and returns the new ids.
      show() {
        const ids = waiting.map((row) => row.id);
        shown = [...shown, ...waiting].sort(compare);
        waiting = [];
        onChange(read());
        return ids;
      },
      sort(next) {
        compare = next;
        shown = [...shown].sort(compare);
        onChange(read());
      },
      pause() {
        paused = true;
        clearTimeout(timer);
        timer = undefined;
        onChange(read());
      },
      resume() {
        paused = false;
        flush();
      },
      stop() {
        clearTimeout(timer);
      },
    };
  }

  const problems = ["Error rate", "Slow responses", "Queue is growing"];
  const services = ["order-api", "payment-gateway", "inventory-sync"];

  function createAlert(i, opened) {
    return {
      id: `ALT-${7300 + i}`,
      problem: problems[i % 3],
      service: services[(i * 2) % 3],
      errors: 0.4 + ((i * 37) % 50) / 10,
      opened,
    };
  }

  const headers = [
    { key: "id", value: "Alert", width: "10rem" },
    { key: "problem", value: "Problem", width: "11rem" },
    { key: "service", value: "Service", width: "10rem" },
    {
      key: "errors",
      value: "Errors",
      width: "8rem",
      columnAlign: "end",
      display: (value) => `${value.toFixed(1)}%`,
    },
    {
      key: "opened",
      value: "Opened",
      width: "9rem",
      columnAlign: "end",
      display: (value) => new Date(value).toLocaleTimeString("en-US"),
    },
  ];

  const compareBy = (key, direction) => (a, b) =>
    (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) *
    (direction === "descending" ? -1 : 1);
  const newestFirst = compareBy("opened", "descending");

  const start = Date.now();
  const live = createLiveRows(
    Array.from({ length: 6 }, (_, i) => createAlert(6 - i, start - i * 420000)),
    {
      every: 1000,
      compare: newestFirst,
      onChange: (next) => (state = next),
    },
  );

  let state = live.read();
  let newIds = [];
  let pausedAt = "";
  let announcedAt = 0;
  /** @type {HTMLButtonElement | null} */
  let pauseButton = null;

  $: offer =
    state.waiting > 0
      ? `Show ${state.waiting} new`
      : state.stale
        ? "Sort again"
        : "";
  $: announceWaiting(state);

  function announceWaiting({ waiting, paused }) {
    const now = Date.now();
    if (waiting === 0 || paused || now - announcedAt < 30_000) return;
    announcedAt = now;
    announce(`${waiting} new alert${waiting === 1 ? "" : "s"}`);
  }

  function show() {
    newIds = live.show();
    // The button that had focus is gone.
    pauseButton?.focus();
  }

  function togglePause() {
    if (state.paused) {
      live.resume();
    } else {
      pausedAt = new Date().toLocaleTimeString("en-US");
      live.pause();
    }
  }

  onMount(() => {
    // Simulate a socket: a value changes 4 times a second, and an alert
    // arrives every 5 seconds.
    let count = 0;
    const socket = setInterval(() => {
      count += 1;
      const row = state.rows[(count * 5) % 6];
      const errors = Math.max(0.1, row.errors + Math.sin(count) / 2);
      live.change(row.id, { errors });
      if (count % 20 === 0) {
        live.arrive(createAlert(6 + count / 20, Date.now()));
      }
    }, 250);
    return () => {
      clearInterval(socket);
      live.stop();
    };
  });
</script>

<div style="font-variant-numeric: tabular-nums">
  <DataTable
    sortable
    externalSort
    fixedLayout
    sortKey="opened"
    sortDirection="descending"
    title="Alerts"
    {headers}
    rows={state.rows}
    on:sort={({ detail }) => {
      live.sort(
        detail.key ? compareBy(detail.key, detail.direction) : newestFirst,
      );
    }}
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
        {#if offer}
          <Button kind="ghost" on:click={show}>{offer}</Button>
        {/if}
        <span
          style="align-self: center; padding-inline: 1rem; white-space: nowrap"
        >
          {state.paused ? `Paused at ${pausedAt}` : "Live"}
        </span>
        <Button
          bind:ref={pauseButton}
          kind="ghost"
          icon={state.paused ? Play : Pause}
          iconDescription={state.paused ? "Resume updates" : "Pause updates"}
          tooltipAlignment="end"
          on:click={togglePause}
        />
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="cell" let:row let:cell>
      {cell.display ? cell.display(cell.value, row) : cell.value}
      {#if cell.key === "id" && newIds.includes(row.id)}
        <Tag size="sm" type="blue">New</Tag>
      {/if}
    </svelte:fragment>
  </DataTable>
</div>
