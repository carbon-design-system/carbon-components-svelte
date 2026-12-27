<script lang="ts">
  import {
    DataTable,
    StepLine,
    StepLineHeader,
  } from "carbon-components-svelte";
  import MachineLearningModel from "carbon-icons-svelte/lib/MachineLearningModel.svelte";

  const view = new URLSearchParams(location.search).get("view");
  const names = ["Receive", "Check", "Send", "Wait", "Answer"];
  const done = { state: "complete" } as const;
  const later = { state: "incomplete" } as const;
  const anna = { name: "Anna Conti", backgroundColor: "purple" } as const;
  const theo = { name: "Theo Zeller", backgroundColor: "teal" } as const;
  const jan = { name: "Jan Hofer", backgroundColor: "cyan" } as const;
  const mia = { name: "Mia Hahn", backgroundColor: "green" } as const;

  const headers = [
    { key: "bank", value: "Bank" },
    { key: "steps", value: "Steps" },
    { key: "due", value: "Answer by" },
  ] as const;
  const rows = [
    {
      id: "zuider",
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
        { state: "current" as const, person: theo },
        later,
        later,
      ],
    },
    {
      id: "saimaa",
      bank: "Saimaa Pankki",
      due: "–",
      label: "The agent checks it, step 2 of 5",
      steps: [
        done,
        { state: "current" as const, icon: MachineLearningModel },
        later,
        later,
        later,
      ],
    },
    {
      id: "daugava",
      bank: "Daugava Banka",
      due: "–",
      label: "Paid back",
      steps: [done, done, done, done, { state: "success" as const }],
    },
    {
      id: "lagan",
      bank: "Lagan Bank",
      due: "–",
      label: "Refused",
      steps: [done, done, done, done, { state: "error" as const }],
    },
  ];
  const approvals = [
    {
      id: "kern",
      label: "Anna Conti said no",
      steps: [
        { state: "complete" as const, person: theo },
        { state: "error" as const, person: anna },
      ],
    },
    {
      id: "ilmtal",
      label: "Jan Hofer is asked, Mia Hahn comes next",
      steps: [
        { state: "complete" as const, person: anna },
        { state: "current" as const, person: jan },
        { state: "incomplete" as const, person: mia },
      ],
    },
    {
      id: "rode",
      label: "All three said yes",
      steps: [
        { state: "complete" as const, person: anna },
        { state: "complete" as const, person: jan },
        { state: "success" as const, person: mia },
      ],
    },
  ];
</script>

{#if view === "people"}
  <div style="padding: 1rem; display: grid; gap: 1rem">
    {#each approvals as { id, label, steps } (id)}
      <StepLine compact labelText={label} {steps} />
    {/each}
  </div>
{:else}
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
{/if}
