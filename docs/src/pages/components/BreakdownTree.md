---
components: ["BreakdownTree"]
description: Breakdown tree splits a number by one dimension after the other, until one group explains it. The way there stays on the page as columns.
---

<script>
  import { BreakdownTree } from "carbon-components-svelte/viz";
  import { CodeSnippet, Stack } from "carbon-components-svelte";

  const rows = [
    { service: "Log storage", region: "Frankfurt", team: "Fraud Detection", change: 16828 },
    { service: "Log storage", region: "Frankfurt", team: "Settlement", change: 9 },
    { service: "Log storage", region: "Frankfurt", team: "Statements", change: -4 },
    { service: "Log storage", region: "Madrid", team: "Fraud Detection", change: 910 },
    { service: "Log storage", region: "Madrid", team: "Reporting", change: 8 },
    { service: "Servers", region: "Frankfurt", team: "Card Payments", change: 1204 },
    { service: "Servers", region: "Madrid", team: "Instant Payments", change: 780 },
    { service: "Databases", region: "Frankfurt", team: "Settlement", change: 520 },
    { service: "Databases", region: "Madrid", team: "Customer Data", change: 267 },
    { service: "Data transfer", region: "Frankfurt", team: "Fraud Detection", change: 411 },
    { service: "Message queues", region: "Madrid", team: "Instant Payments", change: 246 },
    { service: "Backups", region: "Frankfurt", team: "Card Payments", change: -695 },
    { service: "Backups", region: "Madrid", team: "Settlement", change: -314 },
    { service: "Backups", region: "Dallas", team: "Statements", change: -485 },
    { service: "Secrets", region: "Frankfurt", team: "Card Payments", change: 190 },
    { service: "Email delivery", region: "Madrid", team: "Statements", change: 102 },
    { service: "Domain names", region: "Frankfurt", team: "Reporting", change: 55 },
  ];

  const dimensions = [
    { key: "service", text: "Service" },
    { key: "region", text: "Region" },
    { key: "team", text: "Team" },
  ];

  /** @type {Intl.NumberFormatOptions} */
  const euros = {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  };

  /** @type {Intl.NumberFormatOptions} */
  const share = {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  };

  const approvals = [
    { country: "France", card: "Debit", points: -2.17 },
    { country: "France", card: "Credit", points: -0.12 },
    { country: "Austria", card: "Debit", points: -0.08 },
    { country: "Austria", card: "Credit", points: 0.02 },
    { country: "Belgium", card: "Debit", points: 0.06 },
    { country: "Belgium", card: "Credit", points: 0.05 },
  ];

  let path = [{ key: "service", value: "Log storage" }];
</script>

## Basic

Import `BreakdownTree` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `rows` to the data, `value` to the property to add up, and `dimensions` to what the rows can be split by. Pick a group to split it in the next column. Press it again to go back.

Each column has a menu for its split. A dimension is offered once, and only where it has more than one group. The groups of a column always add up to the number above it.

<BreakdownTree
  labelText="November"
  {rows}
  value="change"
  {dimensions}
  format={euros}
/>

In a place narrower than 30rem there is one column at a time, with the picked groups above it. Press one to go back to its split.

## Path

Bind to `path` for the picked groups, for example to filter a chart beside it or to keep them in the URL. Bind to `next` for the split of the last column. The `change` event has both.

<Stack gap={5}>
  <BreakdownTree
    labelText="November"
    {rows}
    value="change"
    {dimensions}
    format={euros}
    bind:path
  />
  <CodeSnippet type="multi" code={JSON.stringify(path, null, 2)} />
</Stack>

## Many groups

Set `limit` to the number of groups a column shows. The smallest of the others become one last row with their sum, and a press shows them. The picked group always stays.

<BreakdownTree
  labelText="November"
  {rows}
  value="change"
  {dimensions}
  format={euros}
  limit={4}
/>

## More is bad

Set `kind` to `"danger"` where more of the value is bad. Groups that go against the whole are gray in both kinds.

<BreakdownTree
  labelText="November"
  {rows}
  value="change"
  {dimensions}
  format={euros}
  limit={6}
  kind="danger"
  path={[{ key: "service", value: "Backups" }]}
/>

## Rates

Rates don't add up. For the change of a rate, set `value` to the share of the change that each row makes up. Below, approvals fell by 2.2 points, and debit cards in France make up nearly all of it.

<BreakdownTree
  labelText="All payments"
  rows={approvals}
  value="points"
  dimensions={[
    { key: "country", text: "Country" },
    { key: "card", text: "Card" },
  ]}
  format={share}
  kind="danger"
/>

## Loading

Set `loading` to `true` while the data loads. With `error`, the text of `errorText` takes the place of the columns, and without `rows`, that of `emptyText`.

<BreakdownTree labelText="November" loading />
