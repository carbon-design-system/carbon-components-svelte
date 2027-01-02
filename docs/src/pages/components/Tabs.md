---
components: ["Tabs", "Tab", "TabContent", "TabsVertical", "TabsSkeleton", "TabsVerticalSkeleton"]
description: Tabs organize content into separate views that can be switched between, with keyboard navigation, disabled states, and layout options.
---

<script>
  import { Box, CodeSnippet, Stack, Tabs, Tab, TabContent, TabsVertical, TabsSkeleton, TabsVerticalSkeleton, Text, DataTable, Button } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Calendar from "carbon-icons-svelte/lib/Calendar.svelte";
  import Information from "carbon-icons-svelte/lib/Information.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";
  import Search from "carbon-icons-svelte/lib/Search.svelte";
  import Activity from "carbon-icons-svelte/lib/Activity.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Chat from "carbon-icons-svelte/lib/Chat.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import Analytics from "carbon-icons-svelte/lib/Analytics.svelte";
</script>

## Basic

Create a basic tab interface with labels and content.

<Tabs>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Sizes

Set `size` to change the tab height. Line tabs support `"sm"`, `"md"`, and `"lg"`; `size` is unset by default, which preserves the original unsized height. An out-of-range value (for example `"xl"` on line tabs) clamps to the type's max — see [Container sizes](#sizes-1) for the full range on container tabs.

### Small

<Tabs size="sm">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

### Medium

<Tabs size="md">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

### Large

<Tabs size="lg">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Selection

Control which tab is active by a stable id, by index, or by changing how arrow keys move the selection.

### Selected by id

Bind `selectedId` and give each `Tab` a stable `id`. Prefer it to `selected`: selection stays on the same logical tab when tabs before it are added, removed or reordered. When set, `selectedId` takes precedence over `selected`.

<FileSource src="/framed/Tabs/TabsSelectedId" />

### Reactive

Use `bind:selected` for a two-way binding with the selected tab index. An index points at a different tab once tabs before it change, so use it only for a fixed set of tabs.

<FileSource src="/framed/Tabs/TabsReactive" />

### Query string

Keep the selected tab in the URL so it survives a reload and can be shared.
`queryParam` returns a store mirrored to a query parameter: it reads the initial
value from the URL and writes changes with `history.replaceState`, so switching
tabs does not add history entries. Bind `selectedId` to the store. Use `parse`
to reject unknown ids so they fall back to `defaultValue`; selecting
`defaultValue` removes the parameter.

Use the query string when the page's hash is taken, or when a link should
keep the scroll position: a hash that matches a tab `id` scrolls the page to
that tab. In an app with a router, pass the router's navigation API as
`replace`.

<FileSource src="/framed/Tabs/TabsQueryString" />

### URL hash

Set `hashLinked` to link each tab to the URL hash, so a link such as
`/settings#activity` opens that tab. Give each `Tab` a stable `id`. After
mount, a hash that matches a tab `id` selects that tab and scrolls it into
view. Selecting a tab writes its `id` to the hash with `history.replaceState`,
so switching tabs does not add history entries, and back and forward
between hashes select the matching tab. A hash that matches no enabled tab
is ignored.

The server can't read the hash, so the server render shows `selected` or
`selectedId`, and selection follows the hash after mount.

<FileSource src="/framed/Tabs/TabsHashLinked" />

### Manual activation

By default, tabs use automatic activation: arrow keys move focus and select the
tab. Set `activation` to `"manual"` so arrow keys only move focus. Press <DocKbd label="Enter" /> or <DocKbd label="Space" /> to select.
Use manual activation when switching panels is expensive.

<Tabs activation="manual">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Events

Listen for tab selection changes.

### Change

Listen for `on:change` to know when the selected tab index changes, whether from a click, keyboard navigation, or a `selected`/`selectedId` update. `event.detail` is the new selected index. The index and the selected tab can change independently when tabs are added, removed, or reordered, so use `bind:selectedId` to track which tab is selected. For the dismiss event, see [Dismissible](#dismissible).

<Tabs on:change={(e) => console.log(e.detail)}>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Overflow

When the tabs exceed the available width, the list scrolls horizontally and backward/forward buttons appear at each end. Scroll by dragging, using the buttons, or moving focus with the arrow keys. Resize the viewport to see the buttons appear and hide.

### Line

<FileSource src="/framed/Tabs/TabsOverflow" />

### Container

<FileSource src="/framed/Tabs/TabsOverflowContainer" />

### Tall

<FileSource src="/framed/Tabs/TabsOverflowTall" />

### Dismissible

<FileSource src="/framed/Tabs/TabsOverflowDismissible" />

### Icon-only

<FileSource src="/framed/Tabs/TabsOverflowIconOnly" />

### List of all tabs

Set `overflow="list"` for many tabs, such as open files. When they don't
fit, a button at the end of the row shows how many there are and opens a
list of all of them to search in. The selected tab always scrolls into
view. Set the list's texts with `listProps`, the props of a `Dropdown`.

<FileSource src="/framed/Tabs/TabsOverflowList" />

Use the `listFooter` slot for an action on many tabs at once, such as closing
the others. It stands below the list, like the
[footer of a Dropdown](/components/Dropdown#footer). An action doesn't close the
list. Call `close` from the slot to close it and move focus back to its button,
or to the selected tab when the tabs fit and the button is gone.

<FileSource src="/framed/Tabs/TabsOverflowListFooter" />

### Vertical

Below the medium breakpoint, vertical tabs collapse into the same horizontal, scrollable row with overflow buttons. Resize the viewport to see them.

<FileSource src="/framed/Tabs/TabsVerticalOverflow" />

## Tab bar actions

Put buttons at the end of the tab bar with the `actions` slot. They sit
beside the tab list, not in it: Tab reaches them after the selected tab,
and arrow keys move between tabs only. When the tabs overflow, the list
scrolls in the space that is left.

<Tabs>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="actions">
    <Button kind="ghost" size="field" icon={Add} iconDescription="Add view" />
    <Button kind="ghost" size="field" icon={Settings} iconDescription="Tab settings" />
  </svelte:fragment>
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Disabled tabs

Set `disabled` on a tab to prevent interaction. Keyboard navigation skips disabled
tabs.

<Tabs>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" disabled />
  <Tab label="Activity" disabled />
  <Tab label="Settings" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
    <TabContent>Settings and configuration options.</TabContent>
  </svelte:fragment>
</Tabs>

## Conditional tabs

Tabs can be conditionally rendered using Svelte's `{#if}` blocks. The component automatically maintains correct indices even when tabs are dynamically added or removed.

If the current selected tab is removed, the next tab is selected.

<FileSource src="/framed/Tabs/TabsConditional" />

## Lazy content

By default, every `TabContent` panel stays mounted and toggles visibility with the `hidden` attribute. Set `lazy` on a panel to defer mounting its slot until that tab is first selected. Set `unmountOnHide` to remove the slot when the tab is deselected — useful for heavy panels such as a DataTable.

| Do | Why |
| --- | --- |
| Set `lazy` on panels with heavy content: tables, charts, forms. | A hidden panel still builds all its markup; `lazy` waits until the tab is first selected. |
| Add `unmountOnHide` when a panel is large and rarely revisited. | It frees the panel's markup again, at the cost of rebuilding it on the next visit. |
| Leave both off when the panel's content must be in server-rendered markup. | Deferred content isn't in the page until its tab is selected. |

<Tabs>
  <Tab label="Overview" />
  <Tab label="Load balancers" />
  <svelte:fragment slot="content">
    <TabContent>Lightweight overview content.</TabContent>
    <TabContent lazy>
      <DataTable
        headers="{[
          { key: "name", value: "Name" },
          { key: "protocol", value: "Protocol" },
          { key: "port", value: "Port" },
          { key: "rule", value: "Rule" }
        ]}"
        rows="{[
          {
            id: "a",
            name: "Load Balancer 3",
            protocol: "HTTP",
            port: 3000,
            rule: "Round robin"
          },
          {
            id: "b",
            name: "Load Balancer 1",
            protocol: "HTTP",
            port: 443,
            rule: "Round robin"
          },
          {
            id: "c",
            name: "Load Balancer 2",
            protocol: "HTTP",
            port: 80,
            rule: "DNS delegation"
          },
        ]}"
      />
    </TabContent>
  </svelte:fragment>
</Tabs>

## Flush content

Set `flush` on `TabContent` to drop the panel's horizontal padding so content, such as a code snippet or table, lines up with the first tab.

<Tabs>
  <Tab label="npm" />
  <Tab label="pnpm" />
  <svelte:fragment slot="content">
    <TabContent flush>
      <CodeSnippet code="npm i carbon-components-svelte" />
    </TabContent>
    <TabContent flush>
      <CodeSnippet code="pnpm i carbon-components-svelte" />
    </TabContent>
  </svelte:fragment>
</Tabs>

## Width

By default, each tab sizes to its label. Set `fullWidth` to `true` for tabs to evenly span the full width of the container.

<Tabs fullWidth>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Navigation

By default, a tab uses `"#"` as a placeholder href and behaves as an in-page
selection control. Provide a real href to make a tab act like a link, useful for
routing each tab to a separate page.

| Tabs | Use when | Semantics |
| :--- | :--- | :--- |
| Default | Tabs switch panels on the same page | Tab list, arrow keys move between tabs |
| `navigation` | Each tab is its own page or URL | Links, the current one has `aria-current="page"` |

### Page navigation

Set `navigation` to render the tabs as page links. The links keep the browser's
Tab order and arrow keys leave them alone. Label the navigation with
`aria-label` and set `selected` or `selectedId` from the current route. Render the
page content below the tabs without `TabContent`. TabsVertical accepts
`navigation` too (see [Sidebar navigation](#sidebar-navigation)).

<Tabs navigation aria-label="Components" selected={1}>
  <Tab label="Accordion" href="/components/Accordion" />
  <Tab label="Breadcrumb" href="/components/Breadcrumb" />
  <Tab label="Button" href="/components/Button" />
</Tabs>

```svelte
<script>
  // The current route, from your router.
  export let pathname;

  const links = [
    { label: "Profile", href: "/settings/profile" },
    { label: "Security", href: "/settings/security" },
  ];

  $: selected = links.findIndex((link) => link.href === pathname);
</script>

<Tabs navigation aria-label="Settings" {selected}>
  {#each links as link}
    <Tab label={link.label} href={link.href} />
  {/each}
</Tabs>
```

### Links

Provide a real href so that activating a tab by mouse or keyboard navigates to the
URL in addition to selecting the tab. The tabs below link to other component pages,
so selecting one navigates there.

<Tabs>
  <Tab label="Accordion" href="/components/Accordion" />
  <Tab label="Breadcrumb" href="/components/Breadcrumb" />
  <Tab label="Button" href="/components/Button" />
  <svelte:fragment slot="content">
    <TabContent>Accordion content</TabContent>
    <TabContent>Breadcrumb content</TabContent>
    <TabContent>Button content</TabContent>
  </svelte:fragment>
</Tabs>

### Intercept default

In a single-page app, intercept navigation to route on the client instead of
triggering a full page load. Listen to the forwarded click event, call
`event.preventDefault()`, and hand the URL to your router. The example below logs
the route to the console instead of navigating.

<FileSource src="/framed/Tabs/TabsNavigation" />

## Icons

Add an icon next to the tab label, or render compact tabs that show only an icon.

### With label

Add an icon next to the tab label with `icon`. The icon renders to the right of
the label by default and shifts left when dismissible is enabled.

<Tabs>
  <Tab label="Calendar" icon={Calendar} />
  <Tab label="Information" icon={Information} />
  <Tab label="Settings" icon={Settings} disabled />
  <svelte:fragment slot="content">
    <TabContent>Calendar content</TabContent>
    <TabContent>Information content</TabContent>
    <TabContent>Settings content</TabContent>
  </svelte:fragment>
</Tabs>

### Icon-only

Set `iconOnly` on Tabs to render compact, square tabs that display only an icon.
Set icon and label on each Tab; the label is the accessible name and the tooltip
shown on hover and focus. Press <DocKbd label="Escape" /> to hide the tooltip without moving the pointer or focus. It shows again on the next hover or focus.

#### Basic

<Tabs iconOnly>
  <Tab label="Search" icon={Search} />
  <Tab label="Activity" icon={Activity} disabled />
  <Tab label="Notifications" icon={Notification} />
  <Tab label="Chat" icon={Chat} />
  <svelte:fragment slot="content">
    <TabContent>Tab Panel 1</TabContent>
    <TabContent>Tab Panel 2</TabContent>
    <TabContent>Tab Panel 3</TabContent>
    <TabContent>Tab Panel 4</TabContent>
  </svelte:fragment>
</Tabs>

#### Large

Set `iconSize` to `"lg"` for large icon-only tabs. The tabs and their icons are enlarged to the large scale.

<Tabs iconOnly iconSize="lg">
  <Tab label="Search" icon={Search} />
  <Tab label="Activity" icon={Activity} disabled />
  <Tab label="Notifications" icon={Notification} />
  <Tab label="Chat" icon={Chat} />
  <svelte:fragment slot="content">
    <TabContent>Tab Panel 1</TabContent>
    <TabContent>Tab Panel 2</TabContent>
    <TabContent>Tab Panel 3</TabContent>
    <TabContent>Tab Panel 4</TabContent>
  </svelte:fragment>
</Tabs>

#### Tooltip placement

The tooltip renders below the tab by default. Use `tooltipAlign` to control
placement, with Popover's `align` names: `"top"`, `"bottom-start"` and so on.
It replaces `tooltipDirection` and `tooltipAlignment`, which still work and are
deprecated. The tooltip automatically flips to the
opposite side if there is not enough space.

<Tabs iconOnly>
  <Tab label="Search" icon={Search} tooltipAlign="top-start" />
  <Tab label="Activity" icon={Activity} tooltipAlign="top" />
  <Tab label="Notifications" icon={Notification} tooltipAlign="top" />
  <Tab label="Chat" icon={Chat} tooltipAlign="top-end" />
  <svelte:fragment slot="content">
    <TabContent>Tab Panel 1</TabContent>
    <TabContent>Tab Panel 2</TabContent>
    <TabContent>Tab Panel 3</TabContent>
    <TabContent>Tab Panel 4</TabContent>
  </svelte:fragment>
</Tabs>

#### Container

Icon-only tabs also work with the container type.

<Tabs type="container" iconOnly>
  <Tab label="Search" icon={Search} />
  <Tab label="Activity" icon={Activity} disabled />
  <Tab label="Notifications" icon={Notification} />
  <Tab label="Chat" icon={Chat} />
  <svelte:fragment slot="content">
    <TabContent>Tab Panel 1</TabContent>
    <TabContent>Tab Panel 2</TabContent>
    <TabContent>Tab Panel 3</TabContent>
    <TabContent>Tab Panel 4</TabContent>
  </svelte:fragment>
</Tabs>

## Dismissible

Set `dismissible` on Tabs to render a close button on each tab. Handle the
dismiss event to remove the tab from your data. Bind `selectedId` with a stable
`id` on each Tab so selection stays coherent without manual index math. The
event detail includes `{ id, label, disabled, hasSecondaryLabel, index }`.
Press <DocKbd label="Delete" /> on the focused tab to dismiss it. Focus moves to the
next tab, or to the previous tab when the last one is dismissed.

### Basic

<FileSource src="/framed/Tabs/TabsDismissible" />

### Icons

Set dismissible on Tabs and pass an icon to each Tab. Icons render on the left of
the label; the close button stays on the right.

<FileSource src="/framed/Tabs/TabsDismissibleIcons" />

### Container

Set `type="container"` and `dismissible` to `true` for dismissible container tabs.

<FileSource src="/framed/Tabs/TabsDismissibleContainer" />

### Open files

Tabs for open files say more than a name:

- `unsaved`: a dot takes the place of the dismiss button. The button is
  back on hover and focus.
- `pinned`: a pin, and no dismiss button. <DocKbd label="Delete" /> does nothing on the
  tab. Put pinned tabs first in your data.
- `badge` slot: a count at the end of the label, such as a small `Tag` with
  `count`. It's part of the tab's name, so give it an `aria-label` that says
  what it counts.
- `secondaryLabelPosition="end"` on Tabs: puts each `secondaryLabel` beside
  the label, for two files with one name.

Screen readers hear "not saved" and "pinned" after the name. Set
`unsavedText` and `pinnedText` on Tabs to translate them.

A click with the middle button also dismisses a tab. For a preview or a
deleted file, style the label.

<FileSource src="/framed/Tabs/TabsFiles" />

## Tabs that move

Set `reorderable` to let readers put the tabs in another order. Tabs doesn't
change your data: put it in the order of `ids` in the `move` event. Give each
`Tab` a stable `id`, use a keyed `{#each}`, and bind `selectedId`.

<FileSource src="/framed/Tabs/TabsReorderable" />

There are three ways to move a tab:

- Drag it. On a touch screen, press it for a moment first, since a swipe
  scrolls the row. Escape cancels.
- Right-click it, press <DocKbd label="Shift" /> + <DocKbd label="F10" />, or on a
  touch screen press it for a moment and let go. A menu opens.
- Press <DocKbd label="Ctrl" /> + <DocKbd label="Shift" /> + an arrow key, <DocKbd label="Home" />
  or <DocKbd label="End" /> (<DocKbd label="Cmd" /> in place of <DocKbd label="Ctrl" /> on macOS).

Pinned tabs move among themselves and stay first. A disabled tab can't be
moved. A tab with an `href` keeps the browser's menu for links, so a pointer
can only drag it. TabsVertical doesn't have `reorderable`.

Screen readers hear the new place once your tabs have changed, such as
"pool.go, 2 of 6". Translate the texts with `translateWithId`.

## Custom label

Use the default slot with `let:selected` to customize the tab label based on
whether the tab is selected.

<Tabs>
  <Tab label="Dashboard" let:selected>
    Dashboard {#if selected}(selected){/if}
  </Tab>
  <Tab label="Monitoring" let:selected>
    Monitoring {#if selected}(selected){/if}
  </Tab>
  <Tab label="Activity" let:selected>
    Activity {#if selected}(selected){/if}
  </Tab>
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

## Skeleton

Show a loading state while tabs load.

<TabsSkeleton count={3} />

### Sizes

Pass the same `size` and `type` as the `Tabs` the skeleton replaces so the page
does not shift when the tabs load. Line skeletons support up to `"lg"`; for
container sizes, see [Container skeleton sizes](#skeleton-sizes).

#### Small

<TabsSkeleton count={3} size="sm" />

#### Medium

<TabsSkeleton count={3} size="md" />

#### Large

<TabsSkeleton count={3} size="lg" />

## Container

Use the container type for a more prominent tab interface.

### Basic

<Tabs type="container">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

### Sizes

Container tabs support the full size range: `"sm"`, `"md"`, `"lg"`, and `"xl"`. `size` is unset by default, which preserves the original unsized height (48px, matching `"lg"`).

#### Small

<Tabs type="container" size="sm">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

#### Medium

<Tabs type="container" size="md">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

#### Large

<Tabs type="container" size="lg">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

#### Extra large

<Tabs type="container" size="xl">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

### Full width

Combine `type="container"` with `fullWidth` for container tabs that evenly span the full width of the container.

<Tabs type="container" fullWidth>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</Tabs>

### Disabled

Container type tabs with disabled states. Set `disabled` on individual tabs to
prevent interaction.

<Tabs type="container">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" disabled />
  <Tab label="Activity" disabled />
  <Tab label="Settings" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
    <TabContent>Settings and configuration options.</TabContent>
  </svelte:fragment>
</Tabs>

### Icons

Container type tabs also support icons via `icon`.

<Tabs type="container">
  <Tab label="Calendar" icon={Calendar} />
  <Tab label="Information" icon={Information} />
  <Tab label="Settings" icon={Settings} disabled />
  <svelte:fragment slot="content">
    <TabContent>Calendar content</TabContent>
    <TabContent>Information content</TabContent>
    <TabContent>Settings content</TabContent>
  </svelte:fragment>
</Tabs>

### Secondary label

Use `secondaryLabel` with container type tabs to display additional context below
the primary label.

<Tabs type="container">
  <Tab label="Engage" secondaryLabel="(21/25)" />
  <Tab label="Analyze" secondaryLabel="(12/16)" />
  <Tab label="Remediate" secondaryLabel="(0/7)" />
  <Tab label="Assets" secondaryLabel="(4/12)" />
  <Tab label="Monitoring" secondaryLabel="(0/10)" disabled />
  <svelte:fragment slot="content">
    <TabContent>Engage content</TabContent>
    <TabContent>Analyze content</TabContent>
    <TabContent>Remediate content</TabContent>
    <TabContent>Assets content</TabContent>
    <TabContent>Monitoring content</TabContent>
  </svelte:fragment>
</Tabs>

### Partial secondary label

When only some tabs use secondaryLabel, the container still applies the taller
min-height so all tab items align. Only tabs with a secondary label show the
two-line layout.

<Tabs type="container">
  <Tab label="Overview" />
  <Tab label="Details" secondaryLabel="(3)" />
  <Tab label="Settings" />
  <svelte:fragment slot="content">
    <TabContent>Overview content</TabContent>
    <TabContent>Details content</TabContent>
    <TabContent>Settings content</TabContent>
  </svelte:fragment>
</Tabs>

### Secondary children slot

Use the `secondaryChildren` slot to customize the secondary label with custom markup (for example, `<strong>` for emphasis).

<Tabs type="container">
  <Tab label="Engage">
    <strong slot="secondaryChildren">(21/25)</strong>
  </Tab>
  <Tab label="Analyze">
    <strong slot="secondaryChildren">(12/16)</strong>
  </Tab>
  <Tab label="Remediate">
    <strong slot="secondaryChildren">(0/7)</strong>
  </Tab>
  <svelte:fragment slot="content">
    <TabContent>Engage content</TabContent>
    <TabContent>Analyze content</TabContent>
    <TabContent>Remediate content</TabContent>
  </svelte:fragment>
</Tabs>

### Icons with secondary label

Container type tabs can combine icon and secondaryLabel for a primary label, icon,
and optional secondary line (for example, counts or status).

<Tabs type="container">
  <Tab label="Calendar" icon={Calendar} secondaryLabel="(12 events)" />
  <Tab label="Information" icon={Information} secondaryLabel="(3 new)" />
  <Tab label="Settings" icon={Settings} secondaryLabel="(2 pending)" disabled />
  <svelte:fragment slot="content">
    <TabContent>Calendar content</TabContent>
    <TabContent>Information content</TabContent>
    <TabContent>Settings content</TabContent>
  </svelte:fragment>
</Tabs>

### Skeleton

Show a loading state for the container tab variant.

<TabsSkeleton type="container" count={3} />

### Skeleton sizes

Container skeletons support the full size range up to `"xl"`, matching
container tabs.

#### Small

<TabsSkeleton type="container" count={3} size="sm" />

#### Medium

<TabsSkeleton type="container" count={3} size="md" />

#### Large

<TabsSkeleton type="container" count={3} size="lg" />

#### Extra large

<TabsSkeleton type="container" count={3} size="xl" />

## Vertical

Use TabsVertical for a tab list beside the panel. Compose it with the same Tab and
TabContent components. From the medium breakpoint up, tabs stack in a vertical column.
On narrower screens, the list becomes a horizontal row with overflow scrolling.
`selected`, `selectedId`, and `activation` all work the same as on Tabs (see [Selection](#selection)).

<TabsVertical>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <Tab label="Settings" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
    <TabContent>Settings and configuration options.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Orientation

By default, TabsVertical switches between the column and the row at the medium breakpoint (672px), based on the viewport width. Set `orientation` to keep one layout at every width. `aria-orientation` and the arrow keys follow the layout: Up/Down in the column, Left/Right in the row. TabsVerticalSkeleton accepts the same prop.

| Value | Layout | Use when |
| --- | --- | --- |
| `undefined` (default) | Column from `md` up, row below | The tabs span most of the page width |
| `"vertical"` | Always the column | A narrow viewport should still show the list beside the panel |
| `"horizontal"` | Always the row | The tabs sit in a narrow container, such as a side panel, on a wide screen |

The breakpoint follows the viewport, not the container. In a 320px side panel on a wide screen, the default keeps the column and squeezes the panel; `orientation="horizontal"` switches to the row.

<Box display="flex" gap={5} wrap="wrap" align="start">
  <Stack gap={3}>
    <Text type="label-01" color="secondary">Default</Text>
    <Box width={320} border="subtle">
      <TabsVertical>
        <Tab label="Dashboard" />
        <Tab label="Monitoring" />
        <Tab label="Activity" />
        <svelte:fragment slot="content">
          <TabContent>Dashboard content</TabContent>
          <TabContent>Monitoring content</TabContent>
          <TabContent>Activity content</TabContent>
        </svelte:fragment>
      </TabsVertical>
    </Box>
  </Stack>
  <Stack gap={3}>
    <Text type="label-01" color="secondary">orientation="horizontal"</Text>
    <Box width={320} border="subtle">
      <TabsVertical orientation="horizontal">
        <Tab label="Dashboard" />
        <Tab label="Monitoring" />
        <Tab label="Activity" />
        <svelte:fragment slot="content">
          <TabContent>Dashboard content</TabContent>
          <TabContent>Monitoring content</TabContent>
          <TabContent>Activity content</TabContent>
        </svelte:fragment>
      </TabsVertical>
    </Box>
  </Stack>
</Box>

### Sidebar navigation

Set `navigation` for a sidebar of page links, such as the sections of a
settings page. It works as on [Tabs](#page-navigation): the links get
`aria-current="page"` instead of tab semantics, and `activation` no longer
applies. Put the current page in the `content` slot, without `TabContent`, so it
renders beside the list.

<TabsVertical navigation aria-label="Components" selected={1}>
  <Tab label="Accordion" href="/components/Accordion" />
  <Tab label="Breadcrumb" href="/components/Breadcrumb" />
  <Tab label="Button" href="/components/Button" />
  <Box slot="content" padding={5}>
    <Text>The Breadcrumb page renders here.</Text>
  </Box>
</TabsVertical>

```svelte
<TabsVertical navigation aria-label="Settings" {selected}>
  {#each links as link}
    <Tab label={link.label} href={link.href} />
  {/each}
  <div slot="content">
    <slot />
  </div>
</TabsVertical>
```

### Sizes

Size defaults to `"xl"`. Set `size` to change tab height in the vertical column
layout. At `"sm"`, labels stay on one line. Size classes apply from the medium
breakpoint up; in the horizontal overflow row below that, `"xl"` uses the large
height.

#### Small

<TabsVertical size="sm">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</TabsVertical>

#### Medium

<TabsVertical size="md">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</TabsVertical>

#### Large

<TabsVertical size="lg">
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Selected

Set `selected` to control the active tab index on mount. As with `Tabs`, bind
`selected` or `selectedId` for two-way updates (see [Selection](#selection)).

<TabsVertical selected={1}>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Disabled

Set disabled on a tab to prevent interaction. Keyboard navigation skips disabled
tabs.

<TabsVertical>
  <Tab label="Dashboard" />
  <Tab label="Monitoring" disabled />
  <Tab label="Activity" />
  <Tab label="Settings" disabled />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Monitoring content for uptime and alerts.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
    <TabContent>Settings and configuration options.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Truncated labels

Long labels wrap to two lines, then truncate with an ellipsis.

<TabsVertical>
  <Tab label="Dashboard" />
  <Tab label="Extra long label that will go two lines then truncate when it gets too long" />
  <Tab label="Activity" />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Content for the second tab.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Icons

Set icon on a tab to show an icon before the label. The icon stays aligned to
the first line when the label wraps or truncates.

<TabsVertical>
  <Tab label="Dashboard" icon={Dashboard} />
  <Tab label="Activity" icon={Activity} />
  <Tab label="Analyze trends across every region and team" icon={Analytics} />
  <Tab label="Settings" icon={Settings} />
  <svelte:fragment slot="content">
    <TabContent>Dashboard content with analytics and overview.</TabContent>
    <TabContent>Activity content for recent user actions.</TabContent>
    <TabContent>Regional trend analysis across teams.</TabContent>
    <TabContent>Settings and configuration options.</TabContent>
  </svelte:fragment>
</TabsVertical>

### Skeleton

Show a loading state with TabsVerticalSkeleton. Set count to control how many
placeholder tabs render.

<TabsVerticalSkeleton count={4} />
