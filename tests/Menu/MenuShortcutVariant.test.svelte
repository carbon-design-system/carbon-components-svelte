<script lang="ts">
  import ComboButton from "carbon-components-svelte/ComboButton/ComboButton.svelte";
  import ContextMenu from "carbon-components-svelte/ContextMenu/ContextMenu.svelte";
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import Menu from "carbon-components-svelte/Menu/Menu.svelte";
  import MenuItem from "carbon-components-svelte/Menu/MenuItem.svelte";
  import MenuButton from "carbon-components-svelte/MenuButton/MenuButton.svelte";
  import OverflowMenu from "carbon-components-svelte/OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "carbon-components-svelte/OverflowMenu/OverflowMenuItem.svelte";

  export let menu: string;
  export let shortcutVariant: "muted" | "soft" | undefined = undefined;

  let anchor: HTMLButtonElement;
</script>

{#if menu === "Menu"}
  <button type="button" bind:this={anchor}>Trigger</button>
  <Menu {anchor} open {shortcutVariant} labelText="File">
    <MenuItem labelText="Save" shortcut="ctrl+s" />
    <MenuItem labelText="Export">
      <MenuItem labelText="As PDF" shortcut="ctrl+p" />
    </MenuItem>
  </Menu>
{:else if menu === "ContextMenu"}
  <ContextMenu open {shortcutVariant} labelText="Actions">
    <ContextMenuOption labelText="Save" shortcut="ctrl+s" />
    <ContextMenuOption labelText="Export">
      <ContextMenuOption labelText="As PDF" shortcut="ctrl+p" />
    </ContextMenuOption>
  </ContextMenu>
{:else if menu === "OverflowMenu"}
  <OverflowMenu open {shortcutVariant}>
    <OverflowMenuItem text="Save" shortcut="ctrl+s" />
    <OverflowMenuItem text="Docs" href="/docs" shortcut="ctrl+d" />
  </OverflowMenu>
{:else if menu === "MenuButton"}
  <MenuButton open labelText="File" {shortcutVariant}>
    <MenuItem labelText="Save" shortcut="ctrl+s" />
  </MenuButton>
{:else}
  <ComboButton open labelText="Save" {shortcutVariant}>
    <MenuItem labelText="Save as" shortcut="ctrl+s" />
  </ComboButton>
{/if}
