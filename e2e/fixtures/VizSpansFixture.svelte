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
</script>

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
