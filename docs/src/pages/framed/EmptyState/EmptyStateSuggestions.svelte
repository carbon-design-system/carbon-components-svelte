<script>
  import {
    DataTable,
    EmptyState,
    filterRecords,
    relaxFilters,
    Stack,
    TableFilters,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const headers = [
    { key: "id", value: "Payment" },
    { key: "bank", value: "Bank" },
    { key: "sent", value: "Sent" },
    { key: "amount", value: "Amount, €", columnAlign: "end" },
  ];
  const rows = [
    ["E2E-7Q4M-20611", "Banca Adriatica", "2026-12-11", 18450],
    ["E2E-7Q4M-20614", "Banca Adriatica", "2026-12-11", 18450],
    ["E2E-7Q4M-20702", "Crédit Lumière", "2026-12-11", 320.5],
    ["E2E-7Q4M-20741", "Banca Adriatica", "2026-12-12", 48],
    ["E2E-7Q4M-20758", "Banca Adriatica", "2026-12-12", 2600],
    ["E2E-7Q4M-20764", "Banca Adriatica", "2026-12-12", 615.2],
    ["E2E-7Q4M-20790", "Polder Spaarbank", "2026-12-14", 95.75],
  ].map(([id, bank, sent, amount]) => ({ id, bank, sent, amount }));

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [
    { key: "sent", op: "eq", values: ["2026-12-12"] },
    { key: "bank", op: "eq", values: ["Banca Adriatica"] },
    { key: "amount", op: "eq", values: [18450] },
  ];
  let countRef;

  $: found = filterRecords(rows, [], filters).length;
  $: ways = relaxFilters(rows, headers, filters);
  $: suggestions = ways.map(({ removed, count }, index) => ({
    id: index,
    label: "Without",
    value: removed.flatMap(({ values }) => values).join(" and "),
    count,
  }));

  /** @param {number} index */
  async function leaveOut(index) {
    filters = ways[index].filters;
    await tick();
    countRef.focus();
  }
</script>

<Stack gap={3}>
  <span bind:this={countRef} tabindex="-1">
    {found === 1 ? "1 payment" : `${found} payments`}
  </span>
  <DataTable {headers} {rows} bind:filters>
    <TableFilters />
    <EmptyState
      slot="noResults"
      align="start"
      titleText="Nothing has all of this"
      {suggestions}
      on:select={({ detail }) => leaveOut(Number(detail.id))}
    />
  </DataTable>
</Stack>
