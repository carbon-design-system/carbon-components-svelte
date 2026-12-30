---
components: ["ActionBar", "ActionBarButton", "ActionBarGroup", "ActionBarDivider", "ActionBarItem", "ActionBarText"]
description: Action bars hold a row of icon buttons, toggles and fields as one tab stop, and collapse what does not fit into a More menu.
---

<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarDivider,
    ActionBarGroup,
    ActionBarItem,
    ActionBarText,
    BadgeIndicator,
    Box,
    Dropdown,
    Search,
    Stack,
    Truncate,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Branch from "carbon-icons-svelte/lib/Branch.svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Cut from "carbon-icons-svelte/lib/Cut.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Paste from "carbon-icons-svelte/lib/Paste.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import Redo from "carbon-icons-svelte/lib/Redo.svelte";
  import Save from "carbon-icons-svelte/lib/Save.svelte";
  import TextBold from "carbon-icons-svelte/lib/TextBold.svelte";
  import TextItalic from "carbon-icons-svelte/lib/TextItalic.svelte";
  import TextUnderline from "carbon-icons-svelte/lib/TextUnderline.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
  import Undo from "carbon-icons-svelte/lib/Undo.svelte";
</script>

## Basic

Put `ActionBarButton` children in an `ActionBar` for commands that sit in a row, such as the formatting tools of an editor. Give it `labelText`: a page with more than one toolbar needs a name for each.

The bar is one tab stop. <DocKbd label="Tab" /> enters it at the button last in focus, and leaves it. <DocKbd label="→" /> and <DocKbd label="←" /> move to the next or previous button and wrap, and they swap under `dir="rtl"`. <DocKbd label="Home" /> and <DocKbd label="End" /> move to the first or last button, and <DocKbd label="Space" /> or <DocKbd label="Enter" /> presses one. Chords with <DocKbd label="Alt" />, <DocKbd label="Ctrl" /> or <DocKbd label="Cmd" /> are left to the browser. An icon-only button shows its `labelText` as a tooltip, with its `shortcut` beside it.

<ActionBar labelText="Document tools">
  <ActionBarButton labelText="Undo" icon={Undo} shortcut="mod+z" />
  <ActionBarButton labelText="Redo" icon={Redo} shortcut="mod+shift+z" />
  <ActionBarDivider />
  <ActionBarButton labelText="Copy" icon={Copy} />
  <ActionBarButton labelText="Delete" icon={TrashCan} kind="danger-ghost" />
</ActionBar>

## Actions

### Icon-only and labeled

A button with an `icon` shows only the icon, and `labelText` becomes its tooltip. Set `iconOnly={false}` to show the label beside the icon, and leave out `icon` for a text button. Set `kind` for another button style, such as `"danger-ghost"` for a destructive action. The default is `"ghost"`.

<ActionBar labelText="Editing">
  <ActionBarButton labelText="Add" icon={Add} />
  <ActionBarButton labelText="Save" icon={Save} iconOnly={false} />
  <ActionBarButton labelText="Publish" iconOnly={false} />
</ActionBar>

Set `iconPosition` to `"start"` to put the icon before the label, for what the button does. Leave a chevron after it.

<ActionBar labelText="Query tools">
  <ActionBarButton labelText="Run" icon={Play} iconOnly={false} iconPosition="start" />
  <ActionBarButton labelText="ledger, replica" icon={ChevronDown} iconOnly={false} />
</ActionBar>

### Groups

Wrap related buttons in an `ActionBarGroup` and name it with `labelText`, so a screen reader says the group's name as focus enters it. An `ActionBarDivider` draws a line between groups, and shows only between two buttons that show.

<ActionBar labelText="Clipboard and history">
  <ActionBarGroup labelText="Clipboard">
    <ActionBarButton labelText="Cut" icon={Cut} />
    <ActionBarButton labelText="Copy" icon={Copy} />
    <ActionBarButton labelText="Paste" icon={Paste} />
  </ActionBarGroup>
  <ActionBarDivider />
  <ActionBarGroup labelText="History">
    <ActionBarButton labelText="Undo" icon={Undo} />
    <ActionBarButton labelText="Redo" icon={Redo} />
  </ActionBarGroup>
</ActionBar>

### Toggle

Set `pressed` to `true` or `false` to make a button a toggle. A toggle shows a fill and a bar under it, so the state does not rest on color, and announces `aria-pressed`. `pressed` is controlled: flip it from `on:click`, so an editor can set it from the selection instead.

<FileSource src="/framed/ActionBar/ActionBarToggle" />

### Single choice

Set `selection="single"` on an `ActionBarGroup` and give each button a `value`. The buttons become the radio buttons of one choice, and `value` on the group is bindable. The arrow keys of the bar move focus between them without choosing, and <DocKbd label="Space" /> or <DocKbd label="Enter" /> chooses.

<FileSource src="/framed/ActionBar/ActionBarChoice" />

### Disabled

A disabled button stays in the tab order and answers to the arrow keys, since focus would otherwise fall to the page when a button turns itself off, as Undo does. It is `aria-disabled`, shows its tooltip, and does not click.

<ActionBar labelText="History">
  <ActionBarButton labelText="Undo" icon={Undo} />
  <ActionBarButton labelText="Redo" icon={Redo} disabled />
</ActionBar>

Set `focusableWhenDisabled` to `false` to disable a button natively, so the tab order and the arrow keys skip it. Use it only for a button that never turns off while it has focus: focus on it is lost when it does.

### Shortcut

Set `shortcut` to show the keys in the tooltip and set `aria-keyshortcuts`. The button clicks when they are pressed, also while it is in the More menu. See [Button](/components/Button#keyboard-shortcut) for the keys.

<ActionBar labelText="Formatting">
  <ActionBarButton labelText="Bold" icon={TextBold} shortcut="mod+b" />
  <ActionBarButton labelText="Italic" icon={TextItalic} shortcut="mod+i" />
  <ActionBarButton labelText="Underline" icon={TextUnderline} shortcut="mod+u" />
</ActionBar>

### Badge

Compose a [BadgeIndicator](/components/BadgeIndicator) in the `badge` slot of an icon-only button. Screen readers skip it, so say the count in `labelText`, which is also what the More menu shows. In the `lg` size, a count of any length keeps clear of the icon. In `md`, keep it to one digit. In `sm` and `xs`, the badge is smaller, and has room for two digits in `sm` and one in `xs`. Use a dot for more.

<ActionBar labelText="Views" size="lg">
  <ActionBarButton labelText="Changes, 12 files" icon={Branch}>
    <BadgeIndicator slot="badge" kind="info" count={12} />
  </ActionBarButton>
  <ActionBarButton labelText="Notifications, new" icon={Notification}>
    <BadgeIndicator slot="badge" />
  </ActionBarButton>
</ActionBar>

## Fields

An `ActionBarItem` holds a control that is not a button, such as a `Dropdown` or a `Search`. It is one stop of the bar, and the control keeps the keys it uses:

| Control | Keeps | The bar takes |
| :--- | :--- | :--- |
| Text field | <DocKbd label="←" /> <DocKbd label="→" /> <DocKbd label="Home" /> <DocKbd label="End" /> | <DocKbd label="←" /> or <DocKbd label="→" /> at the edge of the text |
| `Dropdown` | <DocKbd label="↑" /> <DocKbd label="↓" />, and every arrow while open | <DocKbd label="←" /> <DocKbd label="→" /> |
| Button | None | Every arrow key |

An item never collapses into the menu, since a control cannot be copied into it. Give the bar room for its items, or move them out of it on narrow screens.

<ActionBar labelText="Table tools">
  <ActionBarButton labelText="Add row" icon={Add} />
  <ActionBarItem>
    <Dropdown
      size="sm"
      hideLabel
      labelText="Style"
      selectedId="paragraph"
      items={[
        { id: "paragraph", text: "Paragraph" },
        { id: "heading", text: "Heading" },
      ]}
    />
  </ActionBarItem>
  <ActionBarItem>
    <Search size="sm" labelText="Find" placeholder="Find" />
  </ActionBarItem>
  <ActionBarButton labelText="Copy" icon={Copy} />
</ActionBar>

### Field that grows

Set `grow` on an `ActionBarItem` so it takes the room that is left, such as a query field. Buttons collapse into the menu before the field is narrower than its `minWidth`, and come back when there is room. The default is `"10rem"`.

<ActionBar labelText="Row tools">
  <ActionBarItem grow>
    <Search size="lg" labelText="Find in rows" placeholder="Find in rows" />
  </ActionBarItem>
  <ActionBarButton labelText="Add row" icon={Add} />
  <ActionBarButton labelText="Copy" icon={Copy} />
</ActionBar>

## Text

An `ActionBarText` holds a title, a path or a count. It is not a tab stop. Put the words that matter most in a `<strong>`. Set `grow` so it takes the room that is left and ends in an ellipsis when that is too little. Put a signed number in a `<bdi>`, or its sign moves to the other side in a page from right to left.

<ActionBar labelText="Change">
  <ActionBarText grow><strong>4 files</strong> <bdi>+91 −3</bdi></ActionBarText>
  <ActionBarButton labelText="Copy" icon={Copy} />
  <ActionBarButton labelText="Save" icon={Save} />
</ActionBar>

In a path, the end matters most. Put it in a [Truncate](/components/Truncate) with `clamp="front"`, so the start gives way and the name of the file stays.

<Box width="20rem" maxWidth="100%">
  <ActionBar labelText="File">
    <ActionBarText grow>
      <Truncate clamp="front">platform / services / ledger / pgpool / <strong>pgpool.go</strong></Truncate>
    </ActionBarText>
    <ActionBarButton labelText="Copy" icon={Copy} />
  </ActionBar>
</Box>

## Overflow

### Collapse into a menu

When the bar is narrower than its buttons, the ones that do not fit collapse into a menu behind a More button. The last button goes first. Drag the slider to change the width.

<FileSource src="/framed/ActionBar/ActionBarOverflow" />

A button in the menu keeps its tooltip text as its label, its pressed state as a check, and its `shortcut`, which still works. Choosing it runs the button's own `on:click`. A divider goes when it no longer sits between two buttons that show, and the menu gets one where a divider sat between two of its buttons. When a button collapses while it has focus, focus moves to the More button.

Set `moreText` to rename the More button, and listen for `overflow:change` to see how many collapsed.

### Priority and pinned

`priority` decides which buttons stay. A button with a lower number collapses first, and of equal numbers the last one does. Set `pinned` so a button collapses last, such as the primary action. Before it does, the texts shrink, then go, and the fields and lists get narrower.

<FileSource src="/framed/ActionBar/ActionBarPriority" />

## Sizes

Set `size` to control button height. The default is `"md"`. `"xs"`, `"sm"`, `"md"` and `"lg"` are 24, 32, 40 and 48px.

<Stack gap={4}>
  <ActionBar labelText="Extra small" size="xs">
    <ActionBarButton labelText="Undo" icon={Undo} />
    <ActionBarButton labelText="Redo" icon={Redo} />
  </ActionBar>
  <ActionBar labelText="Small" size="sm">
    <ActionBarButton labelText="Undo" icon={Undo} />
    <ActionBarButton labelText="Redo" icon={Redo} />
  </ActionBar>
  <ActionBar labelText="Medium" size="md">
    <ActionBarButton labelText="Undo" icon={Undo} />
    <ActionBarButton labelText="Redo" icon={Redo} />
  </ActionBar>
  <ActionBar labelText="Large" size="lg">
    <ActionBarButton labelText="Undo" icon={Undo} />
    <ActionBarButton labelText="Redo" icon={Redo} />
  </ActionBar>
</Stack>

## Flush

Set `flush` for a bar from edge to edge of what it is above, such as a log, a diff, an editor or a query result. It has a line below it and a line between two parts, with none inside an `ActionBarGroup`, and every part is as high as the bar. A `Search`, a `TokenSearch`, a `Dropdown` or a `TimeRangePicker` in an `ActionBarItem` loses its own background and border. An `ActionBarDivider` does not show. Two flush bars under each other share one line.

<FileSource src="/framed/ActionBar/ActionBarFlush" />

A flush bar has no room below a `TokenSearch`, so the menu of the field says what is wrong and offers a correction. The sentence that says how the text was read does not show. Show the number of results in an `ActionBarText`.

## Orientation

Set `orientation="vertical"` for a column. The bar moves focus with <DocKbd label="↑" /> and <DocKbd label="↓" />, tooltips open beside the buttons, and the buttons that do not fit the height of the bar's container collapse. Give the container a height.

<Box height="11rem">
  <ActionBar labelText="Tools" orientation="vertical">
    <ActionBarButton labelText="Add" icon={Add} />
    <ActionBarButton labelText="Copy" icon={Copy} />
    <ActionBarButton labelText="Save" icon={Save} />
    <ActionBarButton labelText="Delete" icon={TrashCan} />
    <ActionBarButton labelText="Undo" icon={Undo} />
  </ActionBar>
</Box>

## Events

| Event | On | Fires when | `event.detail` |
| :--- | :--- | :--- | :--- |
| `click` | `ActionBarButton` | The button is pressed, from the bar, the More menu or its `shortcut`. Not while it is disabled. | The `MouseEvent` |
| `change` | `ActionBarGroup` | A button of a `selection="single"` group is chosen. | `value` |
| `overflow:change` | `ActionBar` | The set of collapsed buttons changes, after a resize or when a button is added or removed. | `count` and `ids` |
| `exit` | `ActionBar` | <DocKbd label="Escape" /> is pressed on a control and nothing else, such as an open tooltip or menu, took the key. | None |

## Patterns

### Keep focus in an editor

Set `preserveFocus` so pressing a button with the pointer does not take focus from the editor it acts on. The keyboard path is unchanged: <DocKbd label="Escape" /> first closes an open tooltip, then dispatches `exit`, so the editor can take focus back.

<ActionBar labelText="Formatting" preserveFocus>
  <ActionBarButton labelText="Bold" icon={TextBold} />
  <ActionBarButton labelText="Italic" icon={TextItalic} />
</ActionBar>

## Usage

| Use | When |
| :--- | :--- |
| ActionBar | A row of commands can run out of room, such as an editor's tools. It collapses what does not fit and stays one tab stop. |
| [DataTable](/components/DataTable)'s `Toolbar` | A table needs search, filters and batch actions. It carries the table's own selection state. |
| [SelectionBar](/components/SelectionBar) | The actions act on a selection in a list or a grid, and show only while something is selected. |
| [ToggleButtonGroup](/components/ToggleButtonGroup) | One segmented choice stands alone. It is a single control, with no overflow. |
| [ActionSet](/components/ActionSet) | The buttons sit in the footer of a modal or panel. It stacks them and orders them by kind. |
| [MenuButton](/components/MenuButton) | Every action lives in a menu. An `ActionBar` shows its buttons. |

| Do | Why |
| :--- | :--- |
| Name each bar with `labelText` | A toolbar with no name is announced as "toolbar" alone |
| Name each `ActionBarGroup` with `labelText` | A screen reader says the group's name as focus enters it |
| Pin the primary action only | It takes its room from the texts and the fields |
