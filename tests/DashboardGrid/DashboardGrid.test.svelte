<script lang="ts">
  import DashboardGrid from "carbon-components-svelte/DashboardGrid/DashboardGrid.svelte";

  type Tile = { id: string; name: string; width: 1 | 2 | 3 | 4 };

  export let tiles: ReadonlyArray<Tile> = [
    { id: "all", name: "Payments", width: 1 },
    { id: "value", name: "Value", width: 1 },
    { id: "flow", name: "Flow", width: 3 },
  ];
  export let editing = true;
  export let onChange: (detail: Record<string, unknown>) => void = () => {};
  /** The page takes a change only then. */
  export let accepts = true;

  let grid: DashboardGrid<Tile>;
</script>

<DashboardGrid
  bind:this={grid}
  labelText="Today"
  {tiles}
  {editing}
  tileToString={(tile) => tile.name}
  on:change={({ detail }) => {
    onChange(detail);
    if (accepts) tiles = detail.tiles;
  }}
  let:tile
>
  <h2>{tile.name}</h2>
  <button type="button">Open</button>
</DashboardGrid>
<button type="button" on:click={() => grid.focusTile("flow")}>Find</button>
