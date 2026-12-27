<script>
  import {
    DataTable,
    Slider,
    Toolbar,
    ToolbarColumnSettings,
    ToolbarContent,
  } from "carbon-components-svelte";

  let headers = [
    { key: "volume", value: "Volume" },
    { key: "used", value: "Used" },
    { key: "size", value: "Size", priority: 2 },
    { key: "reads", value: "Reads", priority: 3 },
    { key: "copied", value: "Last copy", priority: 4 },
  ];

  const rows = [
    {
      id: "a",
      volume: "archive-2025",
      used: "84%",
      size: "2,048 GB",
      reads: "120 per second",
      copied: "Today, 04:10",
    },
    {
      id: "b",
      volume: "customer-exports",
      used: "61%",
      size: "512 GB",
      reads: "48 per second",
      copied: "Yesterday, 23:45",
    },
    {
      id: "c",
      volume: "ledger-primary",
      used: "37%",
      size: "8,192 GB",
      reads: "2,310 per second",
      copied: "Today, 06:30",
    },
  ];

  let width = 60;
  /** @type {ReadonlyArray<{ value?: unknown }>} */
  let dropped = [];
</script>

<Slider
  labelText="Width of the table (%)"
  hideTextInput
  min={30}
  max={100}
  bind:value={width}
/>

<div style:max-width="{width}%" style:margin-block="1.5rem">
  <DataTable
    title="Volumes"
    description={dropped.length > 0
      ? `In the expanded rows: ${dropped.map(({ value }) => value).join(", ")}`
      : "Every column has room"}
    expandable
    {headers}
    {rows}
    on:columns={({ detail }) => (dropped = detail.dropped)}
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarColumnSettings bind:headers />
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="expandedRow" let:row>
      Copies of {row.volume} are kept for 35 days.
    </svelte:fragment>
  </DataTable>
</div>
