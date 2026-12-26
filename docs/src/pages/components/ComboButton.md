---
components: ["ComboButton", "MenuItem", "MenuDivider"]
description: ComboButton pairs a primary action with a menu of related secondary actions, so the most common action stays one click away.
---

<script>
  import { ComboButton, MenuDivider, MenuItem } from "carbon-components-svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
</script>

## Basic

Wrap `MenuItem` components in `ComboButton` and set `labelText` for the primary action button. Clicking the label fires `on:click`; clicking the chevron trigger opens the menu. With the chevron focused, <DocKbd label="ArrowDown" /> and <DocKbd label="ArrowUp" /> open the menu on its first or last item. See [Events](#events) for the trigger's other events and the menu's `close` event.

<ComboButton labelText="Save">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
  <MenuItem on:click={() => console.log("Save and close")}>Save and close</MenuItem>
</ComboButton>

## Reactive example

Control the menu state programmatically by binding to `open`.

<FileSource src="/framed/ComboButton/ComboButtonReactive" />

## Label children

Use the `labelChildren` slot for custom content in the primary action button. `labelText` is still used as the accessible name in that case.

<ComboButton labelText="Save document">
  <strong slot="labelChildren">Save</strong>
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

## Trigger

Customize the icon-only chevron button that opens the menu.

### Icon description

The icon-only trigger needs its own accessible label, since it has no visible text. Override `iconDescription` to change it; the default is `"Additional actions"`.

<ComboButton labelText="Save" iconDescription="More save options">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Tooltip position

Set `tooltipAlign` to control where the trigger's tooltip appears, with Popover's `align` names. It replaces `tooltipPosition` and `tooltipAlignment`, which still work and are deprecated. This is independent of `direction`, which controls where the menu opens - the two are separate concerns and can point different ways.

<ComboButton labelText="Save" tooltipAlign="right">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

Set `tooltipAlign` to `"bottom-end"` to align the tooltip with the trigger's end edge, so it stays on screen when the button sits at the end of a row.

<ComboButton labelText="Save" tooltipAlign="bottom-end">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### No tooltip

Set `iconDescription` to an empty string to render the trigger without Carbon's tooltip, the same way [Button](/components/Button#icons) handles an empty `iconDescription`. The trigger then has no accessible name of its own, so only do this when something else in the surrounding context labels it.

<ComboButton labelText="Save" iconDescription="">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

## Size

Set `size` to scale both buttons and each menu item's row height together. The default is the size of a parent `Form` or `InputGroup`, otherwise `"md"`. `ComboButton` only supports the `"primary"` kind.

### Extra small

<ComboButton labelText="Save" size="xs">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Small

<ComboButton labelText="Save" size="sm">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Large

<ComboButton labelText="Save" size="lg">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

## Direction

Set `direction` to `"top"` or `"bottom"` (default) for which side of the trigger the menu opens on. The menu flips to the opposite side when there isn't room on the preferred side. See [Menu placement](/components/Menu#placement) for gap and offset props.

### Top

<ComboButton labelText="Save" direction="top">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Alignment

Set `intrinsicAlign` to `"start"`, `"center"`, or `"end"` (default) to align the menu with the button group: the primary action and the trigger together.

<ComboButton labelText="Save" intrinsicAlign="start">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

## Disabled

Set `disabled` to `true` to disable both the primary action and trigger buttons.

<ComboButton labelText="Save" disabled>
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
</ComboButton>

## Loading

Set `loading` to `true` to show a loading spinner on the primary action button and prevent it from being activated. Use `loadingDescription` to set the accessible description announced while loading. Unlike `disabled`, the trigger button is unaffected — the menu can still be opened while the primary action is in flight.

<ComboButton labelText="Save" loading loadingDescription="Saving">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

## Scrollable

Set `maxHeight` to cap the menu height and scroll the remaining items. A number is treated as pixels; a string is used as any CSS length, such as `"10rem"`. Keyboard navigation scrolls the focused item into view.

<ComboButton labelText="Save" maxHeight="10rem">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
  <MenuItem on:click={() => console.log("Save and close")}>Save and close</MenuItem>
  <MenuItem on:click={() => console.log("Save as template")}>Save as template</MenuItem>
  <MenuItem on:click={() => console.log("Save to drive")}>Save to drive</MenuItem>
</ComboButton>

## Menu items

`MenuItem` takes `disabled`, an `icon`, `kind="danger"` for destructive rows, and nested children for submenus. Use `MenuDivider` between groups. See [MenuButton](/components/MenuButton#menu-items) for the full set of examples and keyboard/hover behavior for submenus.

### Disabled

Set `disabled` on a `MenuItem` to make it non-interactive.

<ComboButton labelText="Save">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem disabled on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Icons

Pass a Carbon icon to `icon`.

<ComboButton labelText="Save">
  <MenuItem icon={Copy} on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
</ComboButton>

### Shortcuts

Set `shortcut` to show an item's keys on the right of the row. The menu only shows the keys: bind the command itself with `onShortcut`. Set `shortcutVariant="soft"` on `ComboButton` to show each shortcut in a filled box instead of plain text.

<ComboButton labelText="Save" shortcutVariant="soft">
  <MenuItem shortcut="mod+shift+s" on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem shortcut="mod+e" on:click={() => console.log("Export")}>Export</MenuItem>
</ComboButton>

### Danger

Set `kind="danger"` on `MenuItem` for a destructive action.

<ComboButton labelText="Save">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
  <MenuDivider />
  <MenuItem icon={TrashCan} kind="danger" on:click={() => console.log("Delete draft")}>
    Delete draft
  </MenuItem>
</ComboButton>

### Nested

Set `labelText` on a `MenuItem` and nest child `MenuItem` rows to get a submenu.

<ComboButton labelText="Save">
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem labelText="Export as">
    <MenuItem on:click={() => console.log("PDF")}>PDF</MenuItem>
    <MenuItem on:click={() => console.log("JPG")}>JPG</MenuItem>
    <MenuItem on:click={() => console.log("PNG")}>PNG</MenuItem>
  </MenuItem>
</ComboButton>

## Events

Respond to trigger button clicks and menu close attempts.

### Trigger events

Clicking the chevron trigger fires `on:click:trigger`, separate from the primary action's `on:click`. The trigger's other native events (`mousedown`, `focus`, `blur`, `mouseover`, `mouseenter`, `mouseleave`) dispatch the same way, each with a `:trigger`-suffixed counterpart alongside the shared, unscoped event.

<ComboButton labelText="Save" on:click:trigger={() => console.log("Trigger clicked")}>
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>

### Close event

Use `on:close` to respond to every close attempt, regardless of cause. The event detail's `trigger` is `"escape-key"`, `"outside-click"`, or `"select"`.

<ComboButton
  labelText="Save"
  on:close={(e) => console.log(e.detail.trigger)}
>
  <MenuItem on:click={() => console.log("Save as")}>Save as</MenuItem>
  <MenuItem on:click={() => console.log("Save a copy")}>Save a copy</MenuItem>
</ComboButton>
