---
components: ["StatusGrid"]
description: Status grid shows the state of many things at once, one cell each, so the few that need help stand out.
keywords: ["health", "machines", "servers", "fleet", "monitoring", "heatmap", "waffle"]
---

<script>
  import { StatusGrid } from "carbon-components-svelte/viz";

  const states = {
    Running: "success",
    Setup: "info",
    Waiting: "neutral",
    "Needs a check": "warning",
    Stopped: "error",
  };
  /** @type {Record<string, [number, Record<number, string>]>} */
  const sites = {
    Turin: [31, { 10: "Setup", 24: "Needs a check", 25: "Needs a check" }],
    Porto: [26, { 4: "Stopped", 15: "Waiting", 16: "Waiting", 22: "Setup" }],
    Lyon: [18, { 7: "Needs a check" }],
  };
  const machines = Object.entries(sites).flatMap(([site, [count, others]]) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${site}-${i + 1}`,
      name: `Press ${i + 1}`,
      site,
      state: others[i + 1] ?? "Running",
    })),
  );
  const porto = machines.filter(({ site }) => site === "Porto");

  /** @type {string | number | null} */
  let selected = "Porto-4";
</script>

## Basic

Import `StatusGrid` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to find which of many things need help, such as machines or servers. For one thing over time, use an [UptimeBar](/components/UptimeBar).

Pass one entry per thing, with its `id` and its `state`. Set `label` to its name, which the tooltip shows. A cell stays in its place while the width is the same, so people learn where a thing is. Keep the order of `data`, and don't sort it by state.

<StatusGrid data={porto} id="id" label="name" state="state" {states} title="Presses in Porto" />

## States

Set `states` to the color of each state, in the order of the legend. Five names also give a cell its shape, so nobody has to tell green from red:

- `"success"` is small, as most of the time it needs no attention.
- `"warning"` is striped.
- `"error"` is a full block.
- `"info"` and `"neutral"` are hollow.

A thing without a state is hatched, and last in the legend. `noValueText` sets its name there, "No data" by default.

The legend counts the cells of each state. Set `legend` to `false` to leave it out.

## Groups

Set `group` to start a line for each site, with its name. Below 480 pixels, the names are above their cells. `labelWidth` sets the room for the names, to line them up with another chart.

<StatusGrid data={machines} id="id" label="name" state="state" group="site" {states} title="Machines" subtitle="Monday, December 14, 2:00 PM" />

## Selectable

Set `selectable` to make each cell a button, such as to show more about it. `selected` is the id of the cell. The `select` event has the cell and its entry.

<StatusGrid data={machines} id="id" label="name" state="state" group="site" {states} selectable bind:selected title="Pick a machine" />

## Size

Cells are 10, 16 or 24 pixels.

<StatusGrid data={porto} id="id" label="name" state="state" {states} size="sm" title="Small" />

<StatusGrid data={porto} id="id" label="name" state="state" {states} size="lg" title="Large" />

## Loading, empty and error

Set `loading` while the data is on its way, and `error` when it could not load. `emptyText` and `errorText` set the texts, and the slots `empty` and `error` take other content, such as a button to try again.

<StatusGrid data={[]} id="id" state="state" {states} emptyText="No machines yet" title="Machines" />

## Toolbar

Set `toolbar` for a table view, a CSV download and fullscreen. Bind `view` to switch to the table yourself.

<StatusGrid data={porto} id="id" label="name" state="state" {states} toolbar title="Presses in Porto" />

## Accessibility

Each group is a list, and a screen reader hears the name and the state of each cell. With `selectable`, the cells are one tab stop, and the arrow keys go from cell to cell.
