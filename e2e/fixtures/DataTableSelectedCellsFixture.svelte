<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import {
    Button,
    CopyButton,
    DataTable,
    IconIndicator,
    InlineLoading,
    OverflowMenu,
    OverflowMenuItem,
    ProgressBar,
    SavingStatus,
    ShapeIndicator,
    Tag,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";
  import Edit from "carbon-components-svelte/icons/Edit.svelte";
  import {
    BulletChart,
    DeltaIndicator,
    HeatStrip,
    RangeIndicator,
    Sparkline,
    StackedBar,
    UptimeBar,
    VarianceIndicator,
    WinLoss,
  } from "carbon-components-svelte/viz";

  const headers = [
    { key: "name", value: "Component" },
    { key: "part", value: "In the cell" },
  ] as const;
  const rows = [
    "IconIndicator",
    "ShapeIndicator",
    "InlineLoading",
    "SavingStatus",
    "ProgressBar",
    "Button",
    "DeltaIndicator",
    "Sparkline",
    "Charts",
    "OverflowMenu",
    "CopyButton",
    "Tag",
    "TextInput",
    "Toggle",
  ].map((name) => ({ id: name, name, part: "" }));

  const uptime = (["ok", "ok", "degraded", "ok", "down", "ok"] as const).map(
    (status, id) => ({ id, status }),
  );
  const runs = [1, 1, -1, 1, 0, -1].map((value, id) => ({ id, value }));
  const kinds = [
    { id: "instant", label: "Instant", value: 50 },
    { id: "credit", label: "Credit", value: 30 },
  ];
</script>

<DataTable
  batchSelection
  selectedRowIds={rows.map((row) => row.id)}
  {headers}
  {rows}
>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "name"}
      {cell.value}
    {:else}
      <div
        data-testid={row.name}
        style="display: flex; align-items: center; gap: 1rem;"
      >
        {#if row.name === "IconIndicator"}
          <IconIndicator kind="failed" label="Failed" />
          <IconIndicator kind="caution-major" label="Delayed" />
        {:else if row.name === "ShapeIndicator"}
          <ShapeIndicator kind="critical" label="Critical" />
          <ShapeIndicator kind="low" label="Low" />
        {:else if row.name === "InlineLoading"}
          <InlineLoading status="active" description="Saving" />
          <InlineLoading status="finished" description="Saved" />
          <InlineLoading status="error" description="Not saved" />
        {:else if row.name === "SavingStatus"}
          <SavingStatus status="saved" />
        {:else if row.name === "ProgressBar"}
          <ProgressBar
            labelText="Upload"
            helperText="40 of 100 MB"
            value={40}
          />
        {:else if row.name === "Button"}
          <Button kind="ghost" size="sm">Open</Button>
          <Button kind="tertiary" size="sm">Retry</Button>
          <Button kind="primary" size="sm">Run</Button>
          <Button kind="ghost" size="sm" icon={Edit} iconDescription="Edit" />
        {:else if row.name === "DeltaIndicator"}
          <DeltaIndicator value={12} label="since Monday" />
        {:else if row.name === "Sparkline"}
          <Sparkline label="Last hour" values={[3, 8, 5, 9]} width={96} />
        {:else if row.name === "Charts"}
          <BulletChart value={82} target={90} max={100} label="Sent" />
          <RangeIndicator
            value={3}
            quartiles={[2, 4, 6]}
            max={10}
            label="Time"
          />
          <HeatStrip values={[2, 5, 9, 14, 21, 30]} label="By hour" />
          <UptimeBar data={uptime} label="Connection" />
          <WinLoss data={runs} label="Runs" />
          <VarianceIndicator value={6} max={10} label="To target" />
          <StackedBar data={kinds} label="Kinds" />
        {:else if row.name === "OverflowMenu"}
          <OverflowMenu iconDescription="Actions">
            <OverflowMenuItem text="Rename" />
          </OverflowMenu>
          <OverflowMenu iconDescription="Actions in place" portalMenu={false}>
            <OverflowMenuItem text="Rename" />
            <OverflowMenuItem text="Copy" />
          </OverflowMenu>
        {:else if row.name === "CopyButton"}
          <CopyButton text="abc-123" />
        {:else if row.name === "Tag"}
          <Tag type="green">Active</Tag>
          <Tag type="outline">Draft</Tag>
          <Tag type="high-contrast" filter>Pinned</Tag>
        {:else if row.name === "TextInput"}
          <TextInput labelText="Note" hideLabel size="sm" value="Checked" />
          <TextInput labelText="Note" hideLabel size="sm" placeholder="Note" />
        {:else}
          <Toggle labelText="Alerts" hideLabel size="sm" toggled />
          <Toggle labelText="Alerts" hideLabel size="sm" />
        {/if}
      </div>
    {/if}
  </svelte:fragment>
</DataTable>
