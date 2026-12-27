<script lang="ts">
  import {
    Dropdown,
    MenuButton,
    MenuItem,
    MultiSelect,
  } from "carbon-components-svelte";

  const items = [
    { id: "3", text: "Version 3" },
    { id: "2", text: "Version 2" },
    { id: "1", text: "Version 1" },
  ];
</script>

<div class="page">
  {#each ["bottom", "top"] as const as direction (direction)}
    <div class="row">
      <MenuButton labelText="Versions {direction}" kind="tertiary" {direction}>
        <MenuItem labelText="Version 2" />
        <MenuItem labelText="Version 1" />
      </MenuButton>
      <Dropdown
        labelText="In place {direction}"
        selectedId="3"
        {items}
        {direction}
        portalMenu={false}
      />
      <MultiSelect
        labelText="In a portal {direction}"
        label="Versions"
        {items}
        {direction}
        portalMenu
      />
    </div>
  {/each}
</div>

<style>
  .page {
    display: grid;
    padding-block: 1rem 12rem;
    gap: 16rem;
  }

  .row {
    display: grid;
    align-items: end;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }
</style>
