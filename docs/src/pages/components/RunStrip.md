---
components: ["RunStrip"]
description: Run strip shows when something ran over a day, with a thin line for what it waits for, so the rows of a table compare at a glance.
---

<script>
  import { DataTable, Stack } from "carbon-components-svelte";
  import { RunStrip } from "carbon-components-svelte/viz";

  const at = (time) => `2027-01-08T${time}Z`;

  /** @type {[string, string]} */
  const day = [at("06:00"), at("16:00")];
  const now = at("15:20");

  const runs = [
    { start: at("08:20"), end: at("11:00") },
    { start: at("12:00") },
  ];

  const headers = [
    { key: "name", value: "Agent", width: "10rem" },
    { key: "runs", value: "Today" },
    { key: "files", value: "Files", width: "5rem" },
  ];

  /** @type {Array<{ id: string; name: string; files: number; runs: import("carbon-components-svelte/viz").RunStripRun[]; waits?: import("carbon-components-svelte/viz").RunStripWait[] }>} */
  const rows = [
    { id: "copy", name: "Copy", files: 4, runs },
    {
      id: "layout",
      name: "Layout",
      files: 2,
      runs: [{ start: at("11:20"), end: at("14:30") }],
      waits: [{ start: at("14:20") }],
    },
    {
      id: "print",
      name: "Print",
      files: 1,
      runs: [{ start: at("10:10"), end: at("13:00") }],
      waits: [{ start: at("13:00"), kind: "error" }],
    },
    {
      id: "proof",
      name: "Proof",
      files: 0,
      runs: [
        { start: at("05:00"), end: at("10:20"), color: "neutral" },
        { start: at("11:00"), end: at("14:10"), color: "neutral" },
      ],
    },
    { id: "legal", name: "Legal", files: 0, runs: [] },
  ];
</script>

## Basic

Import `RunStrip` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `domain` to the time range that the strip covers, and `runs` to when it ran. Times are a `Date`, a number, or ISO text. A run without an `end` goes on until `now`, which a line marks. Without `now`, it goes on to the end of the domain.

<RunStrip domain={day} {runs} {now} label="Copy" utc />

What lies outside the domain is cut. The shortest run is 2 pixels wide.

## Waits

Set `waits` to when it waited for something, drawn as a thin line below the runs. A wait can overlap a run. Set `kind` to `"error"` when it is stuck; where two waits overlap, this one is shown.

<Stack gap={5}>
  <RunStrip domain={day} {runs} waits={[{ start: at("14:00") }]} {now} label="Layout" utc />
  <RunStrip domain={day} runs={[runs[0]]} waits={[{ start: at("11:00"), kind: "error" }]} {now} label="Print" utc />
</Stack>

## In a data table

Give all rows the same `domain`, so that their runs compare. The line of now then goes on from row to row. Set the `color` of a run to `"neutral"` for a pause, or to another color of the charts.

<DataTable size="medium" {headers} {rows}>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "runs"}
      <RunStrip domain={day} runs={row.runs} waits={row.waits} {now} label="Runs" utc />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

| To show | Use |
| :--- | :--- |
| When something ran, in the rows of a table | RunStrip |
| States with names and a time axis, such as what a machine did all day | [StateTimeline](/components/StateTimeline) |
| One range of days in each row, such as a project | [TimelineBar](/components/TimelineBar) |
| How many periods of a service went well | [UptimeBar](/components/UptimeBar) |

## Sizes

Set `size` to `"sm"` for a compact or short table, or to `"lg"`.

<Stack gap={5}>
  {#each ["sm", "md", "lg"] as size (size)}
    <RunStrip {size} domain={day} {runs} waits={[{ start: at("14:00") }]} {now} label="Copy" utc />
  {/each}
</Stack>

## Accessibility

With a `label`, the strip is an image with a sentence for a name: "Layout: 1 run, 11:20 AM to 2:30 PM. Waiting since 2:20 PM". Of several runs, it has the count and the last one. Without a `label`, screen readers skip it.

Set `timeFormat`, `utc` and `locale` to write the times in another way, and `translations` to change the words. In high contrast mode, a wait is dashed and a stuck one is solid, and a run with a `color` is an outline.
