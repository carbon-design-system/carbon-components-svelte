<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import type { ComponentProps } from "svelte";

  export let onClick: (id: string) => void = () => {};
  export let rowHeader: "name" | undefined = undefined;
  export let virtualize: boolean | undefined = undefined;
  export let changes: Record<string, Record<string, unknown>> = {};
  export let editingRowId: string | null = null;
  export let nonEditableRowIds = ["c"];
  export let hasDate = false;
  export let loading = false;
  export let rows = [
    { id: "a", name: "Compute", plan: 100, forecast: 104, reason: "", due: "" },
    { id: "b", name: "Storage", plan: 50, forecast: 50, reason: "", due: "" },
    { id: "c", name: "Network", plan: 30, forecast: 28, reason: "", due: "" },
  ];
  /** Puts the changes in `rows`, as a page does once they're saved. */
  export const save = () => {
    rows = rows.map((row) => ({ ...row, ...changes[row.id] }));
    changes = {};
  };
  /** Drops the changes of a row in place, as a page with one object does. */
  export const drop = (id: string) => {
    delete changes[id];
    changes = changes;
  };
  export const read = () => ({ rows, changes, editingRowId });

  type Row = (typeof rows)[number];

  /** What someone else set the forecast to. */
  export let theirs: number | undefined = undefined;
  export let validateRow: ComponentProps<DataTable<Row>>["validateRow"] = (
    row,
  ) =>
    row.forecast === null
      ? { forecast: "Enter a forecast" }
      : {
          forecast: {
            warn: theirs !== undefined && `Kofi changed this to ${theirs}`,
          },
          reason: row.forecast > row.plan * 1.1 && !row.reason && "Say why",
        };

  type Headers = ComponentProps<DataTable<Row>>["headers"];
  const columns: Headers = [
    { key: "name", value: "Cost center" },
    { key: "plan", value: "Plan", kind: "number" },
    {
      key: "forecast",
      value: "Forecast",
      kind: "number",
      editable: "number",
    },
    { key: "reason", value: "Reason", editable: "text" },
  ];
  const headers: Headers = hasDate
    ? [...columns, { key: "due", value: "Due", editable: true }]
    : columns;
</script>

<DataTable
  sortable
  {headers}
  {rows}
  {rowHeader}
  {virtualize}
  {validateRow}
  locale="en-US"
  {nonEditableRowIds}
  {loading}
  bind:changes
  bind:editingRowId
  on:click:row={({ detail }) => onClick(detail.row.id)}
>
  <svelte:fragment slot="editCell" let:labelText let:set>
    <DatePicker
      datePickerType="single"
      portalMenu
      on:change={({ detail }) => set(detail)}
    >
      <DatePickerInput hideLabel {labelText} />
    </DatePicker>
  </svelte:fragment>
</DataTable>
<button type="button">Elsewhere</button>
