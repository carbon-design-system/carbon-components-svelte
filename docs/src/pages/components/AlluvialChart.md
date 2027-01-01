---
components: ["AlluvialChart"]
description: Alluvial chart shows how an amount splits and joins on its way from left to right.
keywords: ["sankey", "flow", "stages", "split", "ribbon"]
---

<script>
  import { AlluvialChart } from "carbon-components-svelte/viz";

  /** @type {Array<[string, string, string, number]>} */
  const claims = [
    ["Customer", "Seal", "Replaced", 112],
    ["Customer", "Seal", "Refunded", 21],
    ["Customer", "Motor", "Repaired", 64],
    ["Customer", "Motor", "Replaced", 38],
    ["Customer", "Housing", "Replaced", 27],
    ["Customer", "No fault", "Sent back", 58],
    ["Customer", "Wiring", "Repaired", 33],
    ["Installer", "Seal", "Repaired", 41],
    ["Installer", "Wiring", "Repaired", 52],
    ["Installer", "Housing", "Refunded", 9],
    ["Installer", "No fault", "Sent back", 17],
    ["Own service", "Motor", "Repaired", 46],
    ["Own service", "Seal", "Replaced", 24],
    ["Own service", "Wiring", "Repaired", 12],
  ];
  const flows = claims.flatMap(([reporter, cause, result, count]) => [
    { from: reporter, to: cause, count },
    { from: cause, to: result, count },
  ]);

  let selected = "Seal";
</script>

## Basic

Import `AlluvialChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when an amount splits and joins on its way. When there is one way through, use [FunnelChart](/components/FunnelChart).

Pass one row per flow. Rows with the same `source` and `target` are summed. A name is as high as the larger of what flows in and out, and stands in a column by its longest way from a start.

<AlluvialChart data={flows} source="from" target="to" value="count" toolbar title="Who reports what, and what we do" subtitle="Claims in 2026" />

## Colors

Only where a flow starts has a color. Set `colors` to give any name a color, with the flows that leave it.

<AlluvialChart data={flows} source="from" target="to" value="count" colors={{ Customer: "gray", Installer: "gray", "Own service": "gray", Seal: "red" }} title="What happens to seals" subtitle="Claims in 2026" />

## Highlight

Set `highlight` to the names to talk about. They have a color, with the flows that reach and leave them, and the rest turn gray.

<AlluvialChart data={flows} source="from" target="to" value="count" highlight={["Seal"]} title="Most seals are replaced" subtitle="Claims in 2026" />

## Select

Set `selectable` to select a name. The `select` event has its `links`, each with its `rows`.

<AlluvialChart data={flows} source="from" target="to" value="count" selectable bind:selected title="Claims in 2026" />

<div>Selected: {selected ?? "none"}</div>

## Flows that lead back

The chart reads from left to right, so it leaves out a flow that leads back to where it came from, and says how many below. The data table has them all.

<AlluvialChart data={[...flows, { from: "Replaced", to: "Seal", count: 6 }]} source="from" target="to" value="count" toolbar title="Claims in 2026" />

## Loading and empty

<AlluvialChart source="from" target="to" value="count" height={160} loading title="Claims in 2026" />

<AlluvialChart source="from" target="to" value="count" height={160} emptyText="No claims yet" title="Claims in 2026" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per name. The arrow keys go through the names column by column, and each is read with what comes in and what goes out, such as "Motor: 148. From Customer 102, Own service 46. To Repaired 110, Replaced 38". Enter or Space selects. The description names the largest flow. `summary` and `leftOutLabel` change the words.

In a narrow place, the amounts go first, and a name breaks in two lines before it is cut. In high contrast, each flow has an outline.
