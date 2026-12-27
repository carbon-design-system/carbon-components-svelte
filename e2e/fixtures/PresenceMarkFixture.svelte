<script lang="ts">
  import { DataTable, PresenceMark, Stack } from "carbon-components-svelte";

  const view = new URLSearchParams(location.search).get("view");
  const states = [
    { text: "Somebody else is choosing", state: "choosing" as const },
    { text: "Given", state: "given" as const },
    { text: "Given by two at once", state: "conflict" as const },
    { text: "Connection lost, free again", state: "offline" as const },
  ];
  const headers = [
    { key: "name", value: "Name" },
    { key: "mon", value: "Mon 28" },
    { key: "tue", value: "Tue 29" },
    { key: "wed", value: "Wed 30" },
  ] as const;
  const farid = { name: "Farid Rahimi", backgroundColor: "teal" } as const;
  const ines = { name: "Ines Almeida", backgroundColor: "purple" } as const;
  const rows = [
    { id: "piotr", name: "Piotr Nowak", mon: "06–14", tue: "", wed: "" },
    { id: "lena", name: "Lena Krause", mon: "", tue: "14–22", wed: "06–14" },
    { id: "nils", name: "Nils Hartwig", mon: "14–22", tue: "", wed: "" },
  ];
  const marks = new Map([
    ["piotr-mon", { ...ines, state: "given" as const }],
    ["lena-tue", { ...farid, state: "conflict" as const }],
    ["nils-tue", { ...farid, state: "choosing" as const }],
  ]);
</script>

{#if view === "table"}
  <DataTable {headers} {rows}>
    <svelte:fragment slot="cell" let:cell let:row>
      {@const mark = marks.get(`${row.id}-${cell.key}`)}
      {#if mark && cell.value}
        <PresenceMark {...mark}>{cell.value}</PresenceMark>
      {:else if mark}
        <PresenceMark {...mark} />
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
{:else}
  <Stack gap={5} style="padding: 1rem">
    {#each states as { text, state } (text)}
      <div style="display: flex; align-items: center; gap: 1rem">
        <span style="inline-size: 12rem">{text}</span>
        <span style="inline-size: 40px"
          ><PresenceMark {...farid} {state} data-testid={state} /></span
        >
        <span style="inline-size: 12px"
          ><PresenceMark
            {...farid}
            {state}
            data-testid="{state}-narrow"
          /></span
        >
      </div>
    {/each}
  </Stack>
{/if}
