<script>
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

  const TODAY = "2026-06-17";
  const ZOOMS = ["weeks", "months", "quarters"];

  const rows = [
    {
      id: "1",
      name: "Dallas cooling upgrade",
      owner: "Ana Silva",
      status: "Late",
      start: "2026-02-09",
      end: "2026-05-29",
    },
    {
      id: "2",
      name: "Frankfurt cable renewal",
      owner: "Kofi Mensah",
      status: "Done",
      start: "2026-01-12",
      end: "2026-03-27",
    },
    {
      id: "3",
      name: "Raleigh storage move",
      owner: "Mei Tan",
      status: "In progress",
      start: "2026-04-20",
      end: "2026-08-14",
    },
    {
      id: "4",
      name: "Tokyo generator test",
      owner: "Priya Rao",
      status: "Planned",
      start: "2026-06-24",
      end: "2026-06-24",
    },
    {
      id: "5",
      name: "Madrid access control",
      owner: "Yusuf Demir",
      status: "Planned",
      start: "2026-07-06",
      end: "2026-09-25",
    },
    {
      id: "6",
      name: "Toronto roof repair",
      owner: "Ana Silva",
      status: "In progress",
      start: "2026-05-04",
      end: "2026-07-03",
    },
    {
      id: "7",
      name: "Dublin network refresh",
      owner: "Kofi Mensah",
      status: "Planned",
      start: "2026-09-14",
      end: "2027-02-26",
    },
    {
      id: "8",
      name: "Poughkeepsie power audit",
      owner: "Mei Tan",
      status: "In progress",
      start: "2026-03-02",
      end: null,
    },
    {
      id: "9",
      name: "Dallas network refresh",
      owner: "Priya Rao",
      status: "Late",
      start: "2026-06-01",
      end: "2026-06-12",
    },
    {
      id: "10",
      name: "Tokyo storage move",
      owner: "Yusuf Demir",
      status: "Not planned",
      start: null,
      end: null,
    },
  ];

  let axis;
  let selectedIndex = 1;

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
      <TimelineAxis bind:this={axis} {span} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "start"}
      <TimelineBar
        {span}
        start={row.start}
        end={row.end}
        done={row.status === "Done"}
      />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
