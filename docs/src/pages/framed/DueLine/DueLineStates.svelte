<script>
  import {
    DataTable,
    DueLine,
    DueScale,
    UserAvatar,
  } from "carbon-components-svelte";

  const time = (clock, day = "03") => Date.parse(`2026-11-${day}T${clock}:00Z`);

  const range = { from: time("07:00"), to: time("18:00"), now: time("09:12") };

  const headers = [
    { key: "state", value: "State", width: "11rem" },
    { key: "line", value: "Time" },
    { key: "until", value: "Until", width: "5rem" },
  ];

  const rows = [
    {
      id: "ahead",
      state: "Time left",
      until: "15:00",
      line: { since: time("07:30"), due: time("15:00") },
    },
    {
      id: "soon",
      state: "30 minutes or less",
      until: "09:40",
      line: { since: time("07:40"), due: time("09:40") },
    },
    {
      id: "overdue",
      state: "Too late",
      until: "08:30",
      line: { since: time("07:20"), due: time("08:30") },
    },
    {
      id: "urgent",
      state: "Can't wait",
      until: "Now",
      line: { since: time("09:05"), urgent: true },
    },
    {
      id: "later",
      state: "Another day",
      until: "Wed",
      line: { since: time("07:31"), due: time("12:00", "04") },
    },
    {
      id: "begins",
      state: "Begins later",
      until: "16:00",
      line: { since: time("11:00"), due: time("16:00") },
    },
    {
      id: "settled",
      state: "Settled",
      until: "08:20",
      line: { since: time("07:20"), settledAt: time("08:20") },
    },
  ];
</script>

<DataTable size="medium" {headers} {rows}>
  <svelte:fragment slot="cellHeader" let:header>
    {#if header.key === "line"}
      <DueScale {...range} labelText="Time" timeZone="UTC" locale="de" />
    {:else}
      {header.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "line"}
      <DueLine {...range} {...row.line}>
        <UserAvatar name="Sofia Almeida" size="sm" />
      </DueLine>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
