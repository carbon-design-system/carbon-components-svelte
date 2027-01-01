<script>
  import {
    DataTable,
    datePresets,
    DateRangePicker,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const presets = [
    { id: "last-7", label: "Last 7 days", value: datePresets.lastDays(7) },
    { id: "last-30", label: "Last 30 days", value: datePresets.lastDays(30) },
  ];
  const headers = [
    { key: "invoice", value: "Invoice" },
    { key: "customer", value: "Customer" },
    { key: "sent", value: "Sent" },
  ];
  const invoices = [
    { id: "1048", customer: "Nordwind Logistics", daysAgo: 1 },
    { id: "1047", customer: "Atelier Morel", daysAgo: 4 },
    { id: "1046", customer: "Harbor Supply", daysAgo: 12 },
    { id: "1045", customer: "Vogt & Maier", daysAgo: 21 },
    { id: "1044", customer: "Lakeside Clinic", daysAgo: 45 },
  ].map(({ id, customer, daysAgo }) => {
    const sent = new Date();
    sent.setHours(0, 0, 0, 0);
    sent.setDate(sent.getDate() - daysAgo);
    return { id, invoice: id, customer, sent };
  });

  let value = { preset: "last-30" };
  let dates;

  $: rows = invoices.filter(
    ({ sent }) => !dates || (sent >= dates.from && sent <= dates.to),
  );
</script>

<DataTable {headers} {rows}>
  <svelte:fragment slot="cell" let:cell>
    {cell.key === "sent" ? cell.value.toLocaleDateString() : cell.value}
  </svelte:fragment>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
      <DateRangePicker
        type="inline"
        hideLabel
        labelText="Sent"
        {presets}
        maxDate={new Date()}
        bind:value
        bind:dates
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
