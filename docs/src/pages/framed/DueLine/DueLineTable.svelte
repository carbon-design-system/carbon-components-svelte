<script>
  import { DataTable, DueLine, DueScale } from "carbon-components-svelte";

  const time = (clock) => Date.parse(`2026-11-03T${clock}:00Z`);

  // Leave `now` out to follow the clock.
  const range = { from: time("13:00"), to: time("21:00"), now: time("16:30") };

  const headers = [
    { key: "town", value: "Leaves for", width: "9rem" },
    { key: "door", value: "Door", width: "5rem" },
    { key: "came", value: "Time" },
    { key: "leaves", value: "Leaves", width: "6rem" },
  ];

  const rows = [
    { id: "nue", town: "Nürnberg", door: 14, came: "13:30", leaves: "16:45" },
    { id: "ham", town: "Hamburg", door: 13, came: "13:40", leaves: "17:15" },
    { id: "cgn", town: "Köln", door: 12, came: "14:30", leaves: "17:30" },
    { id: "lej", town: "Leipzig", door: 11, came: "14:10", leaves: "18:00" },
    { id: "dtm", town: "Dortmund", door: 10, came: "14:45", leaves: "18:15" },
    { id: "bre", town: "Bremen", door: 14, came: "17:00", leaves: "19:45" },
    { id: "erf", town: "Erfurt", door: 13, came: "17:30", leaves: "20:15" },
  ];
</script>

<DataTable size="medium" {headers} {rows}>
  <svelte:fragment slot="cellHeader" let:header>
    {#if header.key === "came"}
      <DueScale {...range} labelText="Time" timeZone="UTC" locale="de" />
    {:else}
      {header.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "came"}
      <DueLine {...range} since={time(row.came)} due={time(row.leaves)} />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
