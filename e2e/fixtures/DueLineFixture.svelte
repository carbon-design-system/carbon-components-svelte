<script lang="ts">
  import {
    Box,
    DataTable,
    DueLine,
    DueScale,
    Stack,
    UserAvatar,
  } from "carbon-components-svelte";

  const at = (time: string, day = "2026-11-03") =>
    Date.parse(`${day}T${time}:00Z`);
  const range = { from: at("07:00"), to: at("18:00"), now: at("09:12") };
  const headers = [
    { key: "name", value: "Request" },
    { key: "since", value: "Time", width: "60%" },
    { key: "until", value: "Until" },
  ] as const;
  const rows = [
    {
      id: "ahead",
      name: "Refund",
      until: "15:00",
      since: at("07:30"),
      due: at("15:00"),
    },
    {
      id: "before",
      name: "New card",
      until: "12:00",
      since: at("05:52"),
      due: at("12:00"),
    },
    {
      id: "soon",
      name: "Door code",
      until: "09:40",
      since: at("07:40"),
      due: at("09:40"),
    },
    {
      id: "overdue",
      name: "Invoice",
      until: "08:30",
      since: at("07:20"),
      due: at("08:30"),
    },
    {
      id: "urgent",
      name: "Water leak",
      until: "Now",
      since: at("09:11"),
      urgent: true,
    },
    {
      id: "later",
      name: "Lease",
      until: "Wed",
      since: at("07:31"),
      due: at("12:00", "2026-11-04"),
    },
    {
      id: "begins",
      name: "Handover",
      until: "16:00",
      since: at("11:00"),
      due: at("16:00"),
    },
    {
      id: "settled",
      name: "Parking",
      until: "08:20",
      since: at("07:20"),
      due: at("14:00"),
      settledAt: at("08:20"),
    },
  ];
  const scale = { timeZone: "UTC", locale: "en-GB" };
</script>

<Stack gap={7}>
  {#each [undefined, "short"] as const as tableSize}
    <DataTable size={tableSize} {headers} {rows}>
      <svelte:fragment slot="cellHeader" let:header>
        {#if header.key === "since"}
          <DueScale {...range} {...scale} labelText="Time" />
        {:else}{header.value}{/if}
      </svelte:fragment>
      <svelte:fragment slot="cell" let:row let:cell>
        {#if cell.key === "since"}
          <DueLine
            {...range}
            data-testid={row.id}
            since={row.since}
            due={row.due}
            settledAt={row.settledAt}
            urgent={row.urgent}
          >
            <UserAvatar name="Sofia Almeida" size="sm" />
          </DueLine>
        {:else}{cell.value}{/if}
      </svelte:fragment>
    </DataTable>
  {/each}
  <Stack gap={5}>
    {#each ["15rem", "12.5rem"] as width}
      <Box {width}>
        <DueScale {...range} {...scale} />
        <DueLine {...range} size="xs" since={at("08:00")} due={at("13:00")} />
        <DueLine
          {...range}
          size="xs"
          since={at("08:00")}
          settledAt={at("08:40")}
        />
      </Box>
    {/each}
  </Stack>
  <div dir="rtl">
    <DueScale {...range} now={at("17:50")} timeZone="UTC" locale="en-US" />
    <DueLine {...range} now={at("17:50")} urgent />
    <DueLine {...range} now={at("17:50")} due={at("17:55")} />
    <DueLine {...range} since={at("08:00")} due={at("15:00")} />
  </div>
</Stack>
