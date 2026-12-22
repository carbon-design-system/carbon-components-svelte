<script lang="ts">
  import { DataTable } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "الاسم" },
    { key: "region", value: "المنطقة" },
    { key: "cost", value: "التكلفة", columnAlign: "end" },
  ] as const;
  const rows = [
    { id: "a", name: "دفتر الأستاذ", region: "دبي", cost: 473 },
    { id: "b", name: "المطالبات", region: "مدريد", cost: 268 },
  ];
</script>

<div dir="rtl" lang="ar" style="max-width: 600px">
  <DataTable data-testid="plain" title="الخدمات" {headers} {rows} />
  <DataTable data-testid="sortable" sortable {headers} {rows} />
  <DataTable
    data-testid="expandable"
    batchSelection
    expandable
    expandedRowIds={["a"]}
    {headers}
    {rows}
  >
    <svelte:fragment slot="expandedRow">تفاصيل الخدمة</svelte:fragment>
  </DataTable>
</div>
