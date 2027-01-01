<script lang="ts">
  import {
    ComboBox,
    Dropdown,
    Menu,
    MenuItem,
    MultiSelect,
    OverflowMenu,
    OverflowMenuItem,
    SearchMenu,
    SearchMenuItem,
  } from "carbon-components-svelte";

  const names = ["Frankfurt", "London", "Madrid", "Milan", "Paris", "Zurich"];
  const items = names.map((text) => ({ id: text, text }));
  const servers = Array.from({ length: 400 }, (_, index) => ({
    id: `s-${index}`,
    text: `Server ${index + 1}`,
  }));
  let menuAnchor: HTMLButtonElement;
</script>

<main
  style:padding="2rem"
  style:display="grid"
  style:grid-template-columns="repeat(auto-fit, minmax(12rem, 15rem))"
  style:grid-auto-rows="20rem"
  style:gap="2rem"
>
  <Dropdown open size="xs" labelText="Extra small" {items} />
  <MultiSelect open size="sm" labelText="Small" {items} />
  <ComboBox open labelText="Medium" {items} />
  <ComboBox labelText="Servers" size="sm" items={servers} />
  <ComboBox
    labelText="Servers in rows of 32px"
    size="sm"
    items={servers}
    virtualize={{ itemHeight: 32 }}
  />
  <div>
    <OverflowMenu open size="sm" iconDescription="Server actions">
      <OverflowMenuItem text="Restart" />
      <OverflowMenuItem text="Resize" />
    </OverflowMenu>
  </div>
  <div>
    <button type="button" bind:this={menuAnchor}>Edit</button>
    <Menu open anchor={menuAnchor} labelText="Edit">
      <MenuItem labelText="Copy" />
      <MenuItem labelText="Paste" />
    </Menu>
  </div>
  <SearchMenu size="sm" value="lon" labelText="Search">
    <SearchMenuItem text="London" />
    <SearchMenuItem text="Long Beach" />
  </SearchMenu>
</main>
