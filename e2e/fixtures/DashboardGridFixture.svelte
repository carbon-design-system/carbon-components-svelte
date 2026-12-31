<script lang="ts">
  import {
    Button,
    Card,
    CardBody,
    CardHeader,
    CardTitle,
    DashboardGrid,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type Tile = { id: string; name: string; width: 1 | 2 | 3 | 4 };

  const params = new URLSearchParams(window.location.search);
  const editing = !params.has("view");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  let tiles: Tile[] = [
    { id: "all", name: "Payments", width: 1 },
    { id: "in", name: "Settled within 10 s", width: 1 },
    { id: "rejected", name: "Rejected", width: 1 },
    { id: "value", name: "Value", width: 1 },
    { id: "flow", name: "Payments by hour", width: 3 },
    { id: "reasons", name: "Rejected by reason", width: 1 },
    { id: "time", name: "Settlement time", width: 2 },
    { id: "cash", name: "Liquidity", width: 2 },
    { id: "banks", name: "Banks", width: 4 },
  ];
  let grid: DashboardGrid<Tile>;

  const onChange = ({
    detail,
  }: CustomEvent<{ tiles: ReadonlyArray<Tile> }>): void => {
    tiles = [...detail.tiles];
  };
  const tileToString: ComponentProps<DashboardGrid<Tile>>["tileToString"] = (
    tile,
  ) => tile.name;
</script>

<div style="padding: 1rem">
  <DashboardGrid
    bind:this={grid}
    labelText="Payments today"
    {tiles}
    {editing}
    {tileToString}
    on:change={onChange}
    let:tile
  >
    <Card>
      <CardHeader><CardTitle>{tile.name}</CardTitle></CardHeader>
      <CardBody>
        <Button kind="ghost" size="small">Open</Button>
      </CardBody>
    </Card>
  </DashboardGrid>
  <Button
    on:click={() => {
      tiles = [...tiles, { id: "fees", name: "Fees", width: 1 }];
      grid.focusTile("fees");
    }}>Add tile</Button
  >
</div>
