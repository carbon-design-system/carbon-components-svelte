<script lang="ts">
  import { DataTable, Link, StepLine } from "carbon-components-svelte";

  const lena = { name: "Lena Vogt", backgroundColor: "purple" } as const;
  const jonas = { name: "Jonas Weber", backgroundColor: "teal" } as const;
  const isabel = { name: "Isabel Moreau", backgroundColor: "magenta" } as const;

  const headers = [
    { key: "contract", value: "Contract" },
    { key: "steps", value: "Approval", width: "9rem", priority: 2 },
    { key: "waits", value: "Now" },
    { key: "since", value: "Since", priority: 3 },
  ] as const;

  const rows = [
    {
      id: "veltrane",
      contract: "Veltrane Logistics",
      waits: "Waits for Jonas Weber",
      since: "3 days",
      steps: [
        { state: "complete" as const, person: lena },
        { state: "current" as const, person: jonas },
        { state: "incomplete" as const, person: isabel },
      ],
    },
    {
      id: "solvarin",
      contract: "Solvarin Energy",
      waits: "Sent back to Priya Raman",
      since: "1 day",
      steps: [
        { state: "complete" as const, person: lena },
        { state: "error" as const, person: jonas },
        { state: "incomplete" as const, person: isabel },
      ],
    },
    {
      id: "feldmark",
      contract: "Feldmark Foods",
      waits: "Signed",
      since: "9 days",
      steps: [
        { state: "complete" as const, person: lena },
        { state: "complete" as const, person: jonas },
        { state: "complete" as const, person: isabel },
      ],
    },
  ];
</script>

<DataTable {headers} {rows}>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "steps"}
      <StepLine compact steps={row.steps} />
    {:else if cell.key === "contract"}
      <Link href="#{row.id}">{cell.value}</Link>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
