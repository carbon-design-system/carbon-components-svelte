<script lang="ts">
  import {
    RadioTile,
    SelectableTile,
    SelectableTileGroup,
    TileGroup,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; display: grid; gap: 2rem; width: 20rem; padding: 1rem"
>
  <TileGroup
    legendText="Plan"
    name="plan"
    invalid
    invalidText="Choose a plan to continue"
  >
    <RadioTile value="lite">Lite</RadioTile>
    <RadioTile value="standard">Standard</RadioTile>
  </TileGroup>
  <TileGroup
    legendText="Region"
    name="region"
    selected="dallas"
    warn
    warnText="Dallas is close to its limit, so new servers can take up to an hour to start"
  >
    <RadioTile value="dallas">Dallas</RadioTile>
    <RadioTile value="frankfurt">Frankfurt</RadioTile>
  </TileGroup>
  <SelectableTileGroup
    legendText="Add-ons"
    name="add-ons"
    invalid
    invalidText="Choose at least one add-on, or go back and pick a plan that has none"
  >
    <SelectableTile value="backups">Backups</SelectableTile>
    <SelectableTile value="logs">Logs</SelectableTile>
  </SelectableTileGroup>
  <SelectableTileGroup
    legendText="Alerts"
    name="alerts"
    selected={["email"]}
    warn
    warnText="Email can take a few minutes"
  >
    <SelectableTile value="email">Email</SelectableTile>
    <SelectableTile value="sms">SMS</SelectableTile>
  </SelectableTileGroup>
</main>
