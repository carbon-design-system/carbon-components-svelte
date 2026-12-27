<script lang="ts">
  import { Button, DataTable, ProposedChange } from "carbon-components-svelte";

  type Column = "town" | "country";

  const headers = [
    { key: "company", value: "Company" },
    { key: "town", value: "Town" },
    { key: "country", value: "Country" },
  ] as const;

  let rows = [
    { id: "601", company: "Harlan Optik GmbH", town: "Koeln", country: "DE" },
    {
      id: "604",
      company: "Veldkamp Bloemen B.V.",
      town: "Aalsmeer",
      country: "Netherlands",
    },
    {
      id: "605",
      company: "Lenné Keramik GmbH",
      town: "Frankfurt",
      country: "DE",
    },
    {
      id: "609",
      company: "Atelier Moreau SARL",
      town: "GRENOBLE",
      country: "France",
    },
  ];

  let proposals: Record<string, { to: string; warnText?: string }> = {
    "601-town": { to: "Köln" },
    "605-town": {
      to: "Frankfurt (Oder)",
      warnText: "The postal code is the only hint",
    },
    "609-town": { to: "Grenoble" },
    "604-country": { to: "NL" },
    "609-country": { to: "FR" },
  };

  const reasons = { town: "Spelling of the town", country: "Country codes" };
  let column: Column = "town";

  // What has a warning waits for a decision of its own.
  $: ready = Object.keys(proposals).filter(
    (key) => key.endsWith(column) && !proposals[key].warnText,
  );

  function accept() {
    rows = rows.map((row) => {
      const key = `${row.id}-${column}`;
      return ready.includes(key)
        ? { ...row, [column]: proposals[key].to }
        : row;
    });
    proposals = Object.fromEntries(
      Object.entries(proposals).filter(([key]) => !ready.includes(key)),
    );
  }
</script>

<DataTable {headers} {rows}>
  <svelte:fragment slot="cell" let:cell let:row>
    {@const proposal = proposals[`${row.id}-${cell.key}`]}
    {#if proposal}
      <ProposedChange
        pressable
        from={cell.value}
        selected={cell.key === column}
        warn={Boolean(proposal.warnText)}
        warnText={proposal.warnText}
        on:click={() => {
          column = cell.key === "town" ? "town" : "country";
        }}>{proposal.to}</ProposedChange
      >
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>

<Button disabled={ready.length === 0} on:click={accept}>
  {reasons[column]}: accept {ready.length}
</Button>
