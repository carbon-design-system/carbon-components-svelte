<script lang="ts">
  import RadioTile from "carbon-components-svelte/Tile/RadioTile.svelte";
  import TileGroup from "carbon-components-svelte/Tile/TileGroup.svelte";

  // The group's label is its legend, so map the contract's label props onto
  // it and give the group two tiles to carry the state.
  export let hideLabel = false;
</script>

<TileGroup {...$$restProps} hideLegend={hideLabel}>
  <svelte:fragment slot="legendChildren"
    ><slot name="labelChildren" /></svelte:fragment
  >
  <RadioTile value="a">A</RadioTile>
  <RadioTile value="b">B</RadioTile>
</TileGroup>
