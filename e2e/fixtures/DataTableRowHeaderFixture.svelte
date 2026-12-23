<script lang="ts">
  import { DataTable, LayoutDirection } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);
  const size = (params.get("size") ?? undefined) as "compact" | undefined;

  const rows = [
    { id: "a", quote: "Q-2291", supplier: "Kestrel Data Centers", days: 21 },
    { id: "b", quote: "Q-2287", supplier: "Halden Components", days: 42 },
    { id: "c", quote: "Q-2302", supplier: "Orsa Cabling", days: 28 },
    { id: "d", quote: "Q-2275", supplier: "Nordhavn Optics", days: 35 },
  ];
  let selectedRowIds = has("select") ? ["b", "c", "d"] : [];
  let expandedRowIds = has("expand") ? ["b", "c"] : [];
</script>

<main style="inline-size: 640px">
  <LayoutDirection dir={has("rtl") ? "rtl" : "ltr"}>
    <DataTable
      title="Quotes"
      {size}
      rowHeader={has("off") ? undefined : "quote"}
      sortable={has("sort")}
      zebra={has("zebra")}
      batchSelection={has("select")}
      expandable={has("expand")}
      highlightedRowIds={has("highlight") ? ["a", "b"] : []}
      headers={[
        { key: "quote", value: "Quote" },
        { key: "supplier", value: "Supplier" },
        { key: "days", value: "Days", columnAlign: "end" },
      ]}
      {rows}
      bind:selectedRowIds
      bind:expandedRowIds
    >
      <svelte:fragment slot="expandedRow" let:row>
        {row.supplier}
      </svelte:fragment>
    </DataTable>
  </LayoutDirection>
</main>
