<script lang="ts">
  import {
    DataTable,
    StepLine,
    StepLineHeader,
  } from "carbon-components-svelte";

  const names = ["Receive", "Check", "Send", "Wait", "Answer"];
  const done = { state: "complete" } as const;
  const later = { state: "incomplete" } as const;

  const headers = [
    { key: "bank", value: "Bank" },
    { key: "steps", value: "Steps" },
    { key: "due", value: "Answer by" },
  ] as const;

  const rows = [
    {
      id: "zuiderbank",
      bank: "Zuiderbank",
      due: "Dec 18",
      label: "Waiting for the bank for 15 days, step 4 of 5",
      steps: [
        done,
        done,
        done,
        { state: "current" as const, text: "15 days" },
        later,
      ],
    },
    {
      id: "ribera",
      bank: "Banco Ribera",
      due: "–",
      label: "Theo Zeller sends it, step 3 of 5",
      steps: [
        done,
        done,
        { state: "current" as const, person: { name: "Theo Zeller" } },
        later,
        later,
      ],
    },
    {
      id: "daugava",
      bank: "Daugava Banka",
      due: "–",
      label: "The bank paid it back",
      steps: [done, done, done, done, { state: "success" as const }],
    },
    {
      id: "lagan",
      bank: "Lagan Bank",
      due: "–",
      label: "The bank refused",
      steps: [done, done, done, done, { state: "error" as const }],
    },
  ];
</script>

<DataTable {headers} {rows}>
  <svelte:fragment slot="cellHeader" let:header>
    {#if header.key === "steps"}
      <StepLineHeader labels={names} />
    {:else}
      {header.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "steps"}
      <StepLine labelText={row.label} steps={row.steps} />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
