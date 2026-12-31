<script lang="ts">
  import {
    Button,
    Card,
    CardBody,
    CardHeader,
    CardTitle,
    DashboardGrid,
  } from "carbon-components-svelte";

  type Tile = { id: string; name: string; note: string; width: 1 | 2 | 3 | 4 };

  let editing = true;
  let tiles: ReadonlyArray<Tile> = [
    { id: "orders", name: "Orders", note: "214 since midnight", width: 1 },
    { id: "returns", name: "Returns", note: "9 since midnight", width: 1 },
    { id: "stock", name: "Low stock", note: "3 products", width: 2 },
    { id: "week", name: "This week", note: "1,630 orders", width: 3 },
    { id: "staff", name: "On shift", note: "12 people", width: 1 },
  ];
</script>

<Button
  kind="tertiary"
  size="field"
  style="margin-block-end: 1rem"
  on:click={() => (editing = !editing)}
>
  {editing ? "Done" : "Edit page"}
</Button>
<DashboardGrid
  labelText="Warehouse"
  {tiles}
  {editing}
  tileToString={(tile) => tile.name}
  on:change={({ detail }) => (tiles = detail.tiles)}
  let:tile
>
  <Card>
    <CardHeader><CardTitle>{tile.name}</CardTitle></CardHeader>
    <CardBody>{tile.note}</CardBody>
  </Card>
</DashboardGrid>
