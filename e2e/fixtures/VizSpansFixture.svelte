<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { SpanWaterfall } from "carbon-components-svelte/viz";

  const checkout = [
    {
      id: "gw",
      parent: null,
      name: "POST /checkout",
      service: "gateway",
      start: 0,
      ms: 164,
    },
    {
      id: "auth",
      parent: "gw",
      name: "verify session",
      service: "auth",
      start: 3,
      ms: 21,
    },
    {
      id: "api",
      parent: "gw",
      name: "checkout.create",
      service: "api",
      start: 26,
      ms: 92,
    },
    {
      id: "cart",
      parent: "api",
      name: "SELECT cart",
      service: "postgres",
      start: 30,
      ms: 18,
    },
    {
      id: "price",
      parent: "api",
      name: "price.quote",
      service: "pricing",
      start: 50,
      ms: 34,
    },
    {
      id: "rates",
      parent: "price",
      name: "GET rates from the primary cache",
      service: "redis",
      start: 52,
      ms: 4,
      failed: true,
    },
    {
      id: "insert",
      parent: "api",
      name: "INSERT order",
      service: "postgres",
      start: 88,
      ms: 26,
    },
    {
      id: "render",
      parent: "gw",
      name: "render page",
      service: "web",
      start: 120,
      ms: 42,
    },
  ];
  const run = [
    {
      id: 1,
      name: "Read the issue",
      tokens: 4210,
      answer: "2 files",
      model: [0, 2100],
      tool: [2100, 400],
    },
    {
      id: 2,
      name: "Search the code",
      tokens: 6120,
      answer: "31 matches",
      model: [2600, 3200],
      tool: [5900, 1300],
    },
    {
      id: 3,
      name: "Run the tests",
      tokens: 9875,
      answer: "Exit code 1",
      model: [7300, 1800],
      tool: [9200, 6400],
      failed: true,
    },
    {
      id: 4,
      name: "Write the fix",
      tokens: 12040,
      answer: "18 lines",
      model: [15700, 7900],
      tool: [23700, 200],
    },
  ].map(({ model, tool, ...call }) => ({
    ...call,
    parts: [
      { start: model[0], duration: model[1], group: "Model" },
      { start: tool[0], duration: tool[1], group: "Tool", failed: call.failed },
    ],
  }));

  // One night of batch jobs: `?marks=now,due` picks the marks, in minutes
  // after 22:00.
  const params = new URLSearchParams(window.location.search);
  const minute = (value: number) => Date.UTC(2027, 0, 11, 22, value);
  const night = [
    ["Card files in", 0, 24],
    ["Payments clearing", 24, 31],
    ["Postings to accounts", 55, 135],
    ["Interest accrual", 295, 26],
    ["Fees", 321, 22],
    ["General ledger", 343, 48],
    ["Balances for channels", 391, 31],
    ["Open online systems", 422, 19],
  ].map(([name, from, length], i) => ({
    id: i,
    name: String(name),
    kind: i < 3 ? "Ran" : "Planned",
    start: minute(Number(from)),
    end: minute(Number(from) + Number(length)),
  }));
  const MARKS = {
    now: { x: minute(287), label: "Now 02:47" },
    clock: { x: minute(287), label: "" },
    late: { x: minute(438), label: "Now 05:18" },
    restart: { x: minute(304), label: "Last restart 03:04" },
    due: {
      x: minute(450),
      label: "Branches open 05:30",
      kind: "error" as const,
    },
    short: { x: minute(450), label: "Open 05:30", kind: "error" as const },
    warning: { x: minute(120), label: "Backup", kind: "warning" as const },
    success: { x: minute(60), label: "Files", kind: "success" as const },
    info: { x: minute(180), label: "Shift", kind: "info" as const },
    out: { x: minute(900), label: "ATMs 13:00" },
  };
  const marks = params.get("marks")?.split(",") as
    (keyof typeof MARKS)[] | undefined;
  let clock = 287;
  $: current = {
    ...MARKS,
    clock: {
      x: minute(clock),
      label: `現在の処理時刻 ${new Date(minute(clock)).toISOString().slice(11, 16)}`,
    },
  };
</script>

{#if marks}
  <div data-testid="marks" style="max-inline-size: 50rem; padding: 1rem">
    <SpanWaterfall
      data={night}
      id="id"
      parent={() => null}
      start="start"
      end="end"
      label="name"
      group="kind"
      groups={{ Ran: "var(--cds-border-strong)", Planned: "info" }}
      criticalPath={false}
      absolute
      utc
      locale="en-GB"
      size="lg"
      domain={[minute(0), minute(540)]}
      selectable
      selected={params.has("selected") ? 3 : null}
      title="Night batch"
      markers={marks.map((name) => current[name])}
    />
    {#if marks.includes("clock")}
      <button type="button" on:click={() => (clock += 10)}>Later</button>
    {/if}
  </div>
{:else}
  <Stack gap={7} style="max-inline-size: 44rem">
    <h1 class="bx--visually-hidden">Spans</h1>
    <SpanWaterfall
      data={checkout}
      id="id"
      parent="parent"
      start="start"
      duration="ms"
      label="name"
      group="service"
      failed="failed"
      title="POST /checkout"
      data-testid="trace"
    />
    <SpanWaterfall
      data={run}
      id="id"
      parent={() => null}
      start={() => Number.NaN}
      parts="parts"
      label="name"
      failed="failed"
      columns={[
        { key: "tokens", header: "Tokens", align: "end" },
        { key: "answer", header: "Answer" },
      ]}
      criticalPath={false}
      selectable
      selected={3}
      title="Calls of a run"
      data-testid="run"
    />
    <SpanWaterfall
      data={checkout}
      id="id"
      parent="parent"
      start="start"
      duration="ms"
      label="name"
      collapsed={["api"]}
      size="sm"
      title="Small and folded"
    />
    <SpanWaterfall
      loading
      data={[]}
      id="id"
      parent="id"
      start="id"
      title="Loading"
    />
    <SpanWaterfall
      error
      data={[]}
      id="id"
      parent="id"
      start="id"
      title="Failed"
    />
  </Stack>
{/if}
