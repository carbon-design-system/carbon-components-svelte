<script lang="ts">
  import ComboButton from "carbon-components-svelte/ComboButton/ComboButton.svelte";
  import ContentSwitcher from "carbon-components-svelte/ContentSwitcher/ContentSwitcher.svelte";
  import ContentSwitcherSkeleton from "carbon-components-svelte/ContentSwitcher/ContentSwitcherSkeleton.svelte";
  import Switch from "carbon-components-svelte/ContentSwitcher/Switch.svelte";
  import ToolbarMenu from "carbon-components-svelte/DataTable/ToolbarMenu.svelte";
  import Form from "carbon-components-svelte/Form/Form.svelte";
  import MenuItem from "carbon-components-svelte/Menu/MenuItem.svelte";
  import MenuButton from "carbon-components-svelte/MenuButton/MenuButton.svelte";
  import OverflowMenu from "carbon-components-svelte/OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "carbon-components-svelte/OverflowMenu/OverflowMenuItem.svelte";
  import ToggleButton from "carbon-components-svelte/ToggleButtonGroup/ToggleButton.svelte";
  import ToggleButtonGroup from "carbon-components-svelte/ToggleButtonGroup/ToggleButtonGroup.svelte";
  import type { ComponentProps } from "svelte";

  export let size: ComponentProps<Form>["size"] = undefined;
  export let ownSize: "md" | undefined = undefined;
</script>

<Form {size}>
  <ContentSwitcher size={ownSize} data-testid="switcher">
    <Switch text="Grid" />
    <Switch text="List" />
  </ContentSwitcher>
  <ContentSwitcherSkeleton size={ownSize} data-testid="skeleton" />
  <OverflowMenu size={ownSize} iconDescription="More"
    ><OverflowMenuItem text="Export" /></OverflowMenu
  >
  <MenuButton size={ownSize} labelText="Actions"
    ><MenuItem labelText="Export" /></MenuButton
  >
  <ComboButton size={ownSize} labelText="Save"
    ><MenuItem labelText="Save as" /></ComboButton
  >
  <ToggleButtonGroup size={ownSize} labelText="View" data-testid="toggles">
    <ToggleButton value="grid">Grid</ToggleButton>
  </ToggleButtonGroup>
  <ToolbarMenu iconDescription="Table settings"
    ><OverflowMenuItem text="Reset" /></ToolbarMenu
  >
</Form>
