<script lang="ts">
  import {
    Button,
    ContentSwitcher,
    DataTable,
    Switch,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import {
    TimelineAxis,
    TimelineBar,
    timelineSpan,
  } from "carbon-components-svelte/viz";
  import "carbon-components-svelte/css/viz.css";

  const TODAY = "2026-06-17";
  const ZOOMS = ["weeks", "months", "quarters"] as const;

  // `?zoom=weeks` starts there.
  const zoom = new URLSearchParams(location.search).get("zoom") ?? "months";

  const rows = [
    ["Dallas cooling upgrade", "Ana Silva", "Late", "2026-02-09", "2026-05-29"],
    [
      "Frankfurt cable renewal",
      "Kofi Mensah",
      "Done",
      "2026-01-12",
      "2026-03-27",
    ],
    [
      "Raleigh storage move",
      "Mei Tan",
      "In progress",
      "2026-04-20",
      "2026-08-14",
    ],
    [
      "Tokyo generator test",
      "Priya Rao",
      "Planned",
      "2026-06-24",
      "2026-06-24",
    ],
    [
      "Madrid access control",
      "Yusuf Demir",
      "Planned",
      "2026-07-06",
      "2026-09-25",
    ],
    [
      "Toronto roof repair",
      "Ana Silva",
      "In progress",
      "2026-05-04",
      "2026-07-03",
    ],
    [
      "Dublin network refresh",
      "Kofi Mensah",
      "Planned",
      "2026-09-14",
      "2027-02-26",
    ],
    ["Poughkeepsie power audit", "Mei Tan", "In progress", "2026-03-02", null],
    ["Dallas network refresh", "Priya Rao", "Late", "2026-06-01", "2026-06-12"],
    ["Tokyo storage move", "Yusuf Demir", "Not planned", null, null],
  ].map(([name, owner, status, start, end]) => ({
    id: String(name),
    name,
    owner,
    status,
    start,
    end,
  }));

  let axis: TimelineAxis;
  let selectedIndex = ZOOMS.indexOf(zoom as (typeof ZOOMS)[number]);

  $: span = timelineSpan(
    rows.flatMap((row) => [row.start, row.end]),
    { zoom: ZOOMS[selectedIndex], today: TODAY },
  );
</script>

<DataTable
  size="short"
  fixedLayout
  sortable
  headers={[
    { key: "name", value: "Project", width: "13rem", columnPinned: "start" },
    { key: "owner", value: "Owner", width: "9rem" },
    { key: "status", value: "Status", width: "8rem" },
    { key: "start", value: "Schedule", width: `${span.width}px` },
  ]}
  {rows}
>
  <Toolbar size="sm">
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows placeholder="Find a project" />
      <Button kind="ghost" on:click={() => axis.scrollToToday()}>Today</Button>
      <ContentSwitcher
        size="sm"
        bind:selectedIndex
        aria-label="Zoom"
        style="flex: none; inline-size: 18rem"
      >
        <Switch text="Weeks" />
        <Switch text="Months" />
        <Switch text="Quarters" />
      </ContentSwitcher>
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="headerBelow" let:header>
    {#if header.key === "start"}
      <TimelineAxis bind:this={axis} {span} locale="en-US" />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "start"}
      <TimelineBar
        {span}
        start={row.start}
        end={row.end}
        done={row.status === "Done"}
        locale="en-US"
      />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
