<script lang="ts">
  import { DataTable, PresenceMark } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "mon", value: "Mon 28" },
    { key: "tue", value: "Tue 29" },
    { key: "wed", value: "Wed 30" },
  ] as const;

  const rows = [
    { id: "piotr", name: "Piotr Nowak", mon: "06–14", tue: "", wed: "" },
    { id: "lena", name: "Lena Krause", mon: "", tue: "14–22", wed: "06–14" },
    { id: "nils", name: "Nils Hartwig", mon: "14–22", tue: "", wed: "" },
  ];

  const farid = { name: "Farid Rahimi", backgroundColor: "teal" } as const;
  const ines = { name: "Ines Almeida", backgroundColor: "purple" } as const;

  const marks = new Map([
    ["piotr-mon", { ...ines, state: "given" as const }],
    ["nils-tue", { ...farid, state: "choosing" as const }],
  ]);
</script>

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
