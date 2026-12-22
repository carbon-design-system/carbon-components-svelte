<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  const quarters = ["Q1", "Q2", "Q3"];
  const headers: ComponentProps<DataTable>["headers"] = [
    { key: "name", value: "Cost center" },
    { key: "total", value: "Total", columnAlign: "end" },
    ...quarters.flatMap((group) => [
      {
        key: `${group}-plan`,
        value: "Plan",
        group,
        columnAlign: "end" as const,
      },
      {
        key: `${group}-actual`,
        value: "Actual",
        group,
        columnAlign: "end" as const,
      },
    ]),
  ];
  const rows: ComponentProps<DataTable>["rows"] = Array.from(
    { length: 12 },
    (_, index) => ({
      id: `row-${index}`,
      name: ["Payments", "Search", "Order platform"][index % 3],
      total: 6000 + index,
      ...Object.fromEntries(
        quarters.flatMap((group) => [
          [`${group}-plan`, 1000 + index],
          [`${group}-actual`, 990 + index],
        ]),
      ),
    }),
  );
</script>

<main>
  <h1>Header groups</h1>
  {#each ["compact", "short", "medium", undefined, "tall"] as const as size (size)}
    <DataTable
      data-testid={size ?? "default"}
      title="Size {size ?? 'default'}"
      headingLevel={2}
      sortable
      batchSelection
      batchExpansion
      {size}
      selectedRowIds={["row-0"]}
      {headers}
      rows={rows.slice(0, 2)}
    />
  {/each}
  <DataTable
    data-testid="plain"
    title="Without sorting"
    headingLevel={2}
    {headers}
    rows={rows.slice(0, 2)}
  />
  <DataTable
    data-testid="loading"
    title="First load"
    headingLevel={2}
    sortable
    batchSelection
    loading
    skeletonCount={3}
    {headers}
  />
  <DataTable
    data-testid="sticky"
    title="Sticky header"
    headingLevel={2}
    sortable
    stickyHeader
    stickyHeaderMaxHeight={240}
    {headers}
    {rows}
  />
</main>
