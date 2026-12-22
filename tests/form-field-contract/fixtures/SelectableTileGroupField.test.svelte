<script lang="ts">
  import SelectableTile from "carbon-components-svelte/Tile/SelectableTile.svelte";
  import SelectableTileGroup from "carbon-components-svelte/Tile/SelectableTileGroup.svelte";

  // The group's label is its legend, so map the contract's label props onto
  // it and give the group two tiles to carry the state.
  export let hideLabel = false;
</script>

<SelectableTileGroup {...$$restProps} hideLegend={hideLabel}>
  <svelte:fragment slot="legendChildren"
    ><slot name="labelChildren" /></svelte:fragment
  >
  <SelectableTile value="a">A</SelectableTile>
  <SelectableTile value="b">B</SelectableTile>
</SelectableTileGroup>
