---
components: ["SpanWaterfall"]
description: Span waterfall shows a trace as a tree of intervals on one time scale, one span per row, with the chain that decided the total outlined.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { SpanWaterfall } from "carbon-components-svelte/viz";

  const checkout = [
    { id: "gw", parent: null, name: "POST /checkout", service: "gateway", start: 0, ms: 164 },
    { id: "auth", parent: "gw", name: "verify session", service: "auth", start: 3, ms: 21 },
    { id: "api", parent: "gw", name: "checkout.create", service: "api", start: 26, ms: 92 },
    { id: "cart", parent: "api", name: "SELECT cart", service: "postgres", start: 30, ms: 18 },
    { id: "price", parent: "api", name: "price.quote", service: "pricing", start: 50, ms: 34 },
    { id: "cache", parent: "price", name: "GET rates", service: "redis", start: 52, ms: 4 },
    { id: "tax", parent: "price", name: "tax.calculate", service: "pricing", start: 58, ms: 24 },
    { id: "insert", parent: "api", name: "INSERT order", service: "postgres", start: 88, ms: 26 },
    { id: "queue", parent: "api", name: "publish order.created", service: "kafka", start: 114, ms: 3 },
    { id: "render", parent: "gw", name: "render confirmation", service: "web", start: 120, ms: 42 },
  ];
  // The same shape, as a slow batch job with real times.
  const at = (s) => new Date(2026, 8, 21, 14, 3, 7 + s);
  const timed = checkout.map((span) => ({ ...span, at: at(span.start), until: at(span.start + span.ms) }));

  let collapsed = ["price"];
  const run = [
    {
      id: 1,
      name: "Read the issue",
      tokens: 4210,
      answer: "2 files",
      stretches: [
        { start: 0, duration: 2100, group: "Model" },
        { start: 2100, duration: 400, group: "Tool" },
      ],
    },
    {
      id: 2,
      name: "Run the tests",
      tokens: 9875,
      answer: "Exit code 1",
      failed: true,
      stretches: [
        { start: 2600, duration: 1800, group: "Model" },
        { start: 4500, duration: 6400, group: "Tool", failed: true },
      ],
    },
    {
      id: 3,
      name: "Write the fix",
      tokens: 12040,
      answer: "18 lines",
      stretches: [
        { start: 11000, duration: 7900, group: "Model" },
        { start: 19000, duration: 200, group: "Tool" },
      ],
    },
  ];

  const night = (minutes) => Date.UTC(2027, 0, 11, 22, minutes);
  const batch = [
    { id: "cards", name: "Card files in", state: "Ran", start: night(0), end: night(24) },
    { id: "clearing", name: "Payments clearing", state: "Ran", start: night(24), end: night(55) },
    { id: "postings", name: "Postings to accounts", state: "Ran", start: night(55), end: night(190) },
    { id: "interest", name: "Interest accrual", state: "Planned", start: night(295), end: night(343) },
    { id: "ledger", name: "General ledger", state: "Planned", start: night(343), end: night(391) },
    { id: "balances", name: "Balances for channels", state: "Planned", start: night(391), end: night(422) },
  ];

  /** @type {string | number | null} */
  let selected = "price";
</script>

## Basic

Import `SpanWaterfall` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

A trace is a tree of intervals: each span has a parent and a place in time. Each span is a row, under its parent and indented, on one time axis.

Pass one row per span with `id`, `parent`, `start`, and `duration` accessors. A span with no parent is a root. Starts may be offsets in milliseconds, as here, or times. The axis is labeled with offsets from the first start, in whole seconds, minutes, or hours. Set `label` for the row names and `group` to color spans by service.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" title="POST /checkout, 164 ms" />

## Critical path

The chain from the root through whichever child ends last is the critical path: those spans decided how long the whole took, and they are outlined. Set `criticalPath` to `false` to draw them like the rest.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" criticalPath={false} title="POST /checkout, no critical path" />

## Failed spans

Set `failed` to read whether a span failed. It takes the error color and a hatch, and an icon by its name.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" failed={(span) => span.id === "cache"} title="POST /checkout, no rates" />

## Parts and columns

A row can hold several stretches, such as a model that thinks and then the tool it calls. Set `parts` to read them: each has a `start`, a `duration` or an `end`, a `group`, and may be `failed`. A thin line under them is the whole span, so a wait shows as a gap. Without `duration` or `end`, a span runs from its first part to its last.

Set `columns` to write fields of the data beside the time. A column has a `key`, a `header`, an `align`, and a `format`. Fill the `cell` slot for anything but text.

<SpanWaterfall
  data={run}
  id="id"
  parent={() => null}
  start={(call) => call.stretches[0].start}
  parts="stretches"
  label="name"
  failed="failed"
  columns={[
    { key: "tokens", header: "Tokens", align: "end" },
    { key: "answer", header: "Answer" },
  ]}
  criticalPath={false}
  title="Calls of a run"
/>

## Folding

Every span with children has a toggle. Bind `collapsed`, a list of ids, or listen for `toggle`, to fold a subtree away and remember it.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" bind:collapsed title="POST /checkout, pricing folded" />

## Times

Give `end` instead of `duration` when the data has both ends. Set `absolute` to label the axis with times of day rather than offsets, which suits spans whose `start` is a real time. A trace shorter than a second falls back to offsets, since no time of day would tell it apart.

<SpanWaterfall data={timed} id="id" parent="parent" start="at" end="until" label="name" group="service" absolute title="Nightly export at 14:03" />

## Markers

Set `markers` to mark moments with a line over all rows, such as now and a deadline of planned work. Each has an `x`, which is a time like a span's `start`, a `label` and a `kind` for its color. Write the time into the label if it matters. A marker outside the time range is not drawn, and it never makes the range longer, so set `domain` to make room for a deadline.

<SpanWaterfall
  data={batch}
  id="id"
  parent={() => null}
  start="start"
  end="end"
  label="name"
  group="state"
  groups={{ Planned: "info", Ran: "neutral" }}
  criticalPath={false}
  absolute
  utc
  locale="en-GB"
  domain={[night(0), night(540)]}
  markers={[
    { x: night(287), label: "Now 02:47" },
    { x: night(450), label: "Branches open 05:30", kind: "error" },
  ]}
  title="Night batch"
/>

## Colors and sizes

Set `groups` to give a group a color: a semantic name, a categorical index, a viz token name, or any CSS color. `size` is `"sm"`, `"md"`, or `"lg"`.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" groups={{ postgres: "warning", kafka: "info" }} size="sm" title="POST /checkout, stores highlighted" />

## Selectable

Set `selectable` to pick a span from its row. Bind `selected`, a span's id, or listen for `select`, whose detail has the span and its `datum`.

<SpanWaterfall data={checkout} id="id" parent="parent" start="start" duration="ms" label="name" group="service" selectable bind:selected title="Pick a span" />

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `data`, the waterfall says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={7}>
  <SpanWaterfall loading data={[]} id="id" parent="parent" start="start" duration="ms" label="name" group="service" title="POST /checkout" />
  <SpanWaterfall error data={[]} id="id" parent="parent" start="start" duration="ms" label="name" group="service" title="POST /checkout" />
  <SpanWaterfall data={[]} id="id" parent="parent" start="start" duration="ms" label="name" group="service" emptyText="No spans yet" title="POST /checkout" />
</Stack>

## Accessibility

The waterfall is a table: the `title` is its caption and each span's name is a row header. The time of a span is read as text, such as "postgres, 18ms, starts at 30ms", together with its parts and whether it is on the critical path. The labels of the `markers` are a list before the table; a marker without a label is only drawn. A name is cut after 192 pixels, and its `title` has all of it. Set `translations` to translate the words.

The fold buttons and, with `selectable`, the names are one tab stop. The up and down arrows move between rows, and the left and right arrows between a fold button and its name. Time runs from left to right in right-to-left languages too.
