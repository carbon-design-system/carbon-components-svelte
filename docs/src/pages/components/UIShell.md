---
components:
  [
    "Header",
    "HeaderAction",
    "HeaderActionLink",
    "HeaderSearch",
    "HeaderNav",
    "HeaderNavItem",
    "HeaderNavMenu",
    "HeaderSideNavItems",
    "HeaderPanelDivider",
    "HeaderPanelGroup",
    "HeaderPanelLink",
    "HeaderPanelLinks",
    "HeaderUtilities",
    "ProfileMenu",
    "ProfileMenuHeader",
    "ProfileMenuList",
    "ProfileMenuItem",
    "ProfileMenuDetail",
    "ProfileMenuDivider",
    "HeaderSwitcher",
    "SideNav",
    "SideNavFilter",
    "SideNavItems",
    "SideNavLink",
    "SideNavMenu",
    "SideNavMenuItem",
    "SideNavDivider",
    "Content",
    "SkipToContent",
    "HeaderGlobalAction",
    "UIShellContainer",
  ]
description: The UI shell provides components for building application shells and navigation — header, side navigation, and content areas.
keywords: ["navbar", "sidebar", "hamburger", "topbar"]
---

## Header

Create a basic header with the header component. Open these examples in a new tab to experience them in full. For whole apps, with a side nav, a list and its details, see [App frame](/app-frame).

### Basic header

The header stays at the top of the window. In a window lower than 384 pixels and narrower than 1056, such as a laptop at 400% zoom or a phone held sideways, it scrolls with the page to leave room for the content. It still stays while one of its panels or the side navigation is open.

<FileSource src="/framed/UIShell/Header" />

### Navigation menus

Group related links behind a dropdown with `HeaderNavMenu` inside `HeaderNav`, as shown in the "Manage" menu in the example above. Clicking the trigger toggles the dropdown; clicking a `HeaderNavItem` link inside it also collapses the dropdown, since the click bubbles up to the trigger.

Keyboard support follows the WAI-ARIA menu pattern: <DocKbd label="Enter" />, <DocKbd label="Space" />, <DocKbd label="ArrowDown" />, or <DocKbd label="ArrowUp" /> open the menu and move focus to the first or last item, <DocKbd label="ArrowDown" />/<DocKbd label="ArrowUp" /> move between items once open, and <DocKbd label="Escape" /> closes the menu and returns focus to the trigger.

`HeaderNav` is a WAI-ARIA menubar, so its top-level items (`HeaderNavItem`s and `HeaderNavMenu` triggers) are a single <DocKbd label="Tab" /> stop: the current page item (or the first item) takes focus, and the arrow keys move between the rest. <DocKbd label="ArrowLeft" />/<DocKbd label="ArrowRight" /> move between top-level items (wrapping at either end), <DocKbd label="Home" />/<DocKbd label="End" /> jump to the first or last, and typing a character focuses the next item whose label starts with it. While a menu is open, <DocKbd label="ArrowLeft" />/<DocKbd label="ArrowRight" /> close it and move to the adjacent top-level item, opening its menu and focusing the first item when it is a `HeaderNavMenu`. In a right-to-left layout, <DocKbd label="ArrowLeft" /> and <DocKbd label="ArrowRight" /> swap. Typing a character focuses the next menu item starting with it.

Set `icon` on `HeaderNavMenu` to render a trailing icon between the text and the chevron, or use the `icon` slot. Replace the label with the `textChildren` slot when it needs custom content; the trigger's accessible name follows what is rendered.

<FileSource src="/framed/UIShell/HeaderNavMenuTrigger" />

`HeaderNavMenu` dispatches `close` with `event.detail.trigger` set to `"escape-key"`, `"outside-click"`, or `"blur"` (focus moved elsewhere, including with the arrow keys):

```svelte
<HeaderNavMenu
  text="Manage"
  on:close={(event) => console.log(event.detail.trigger)}
>
  <HeaderNavItem href="/account" text="Account" />
</HeaderNavMenu>
```

### Links instead of a menu bar

By default, a screen reader announces `HeaderNav` as the menu bar of an application, and its links are missing from the list of links on the page. Set `links` on `HeaderNav` and `HeaderSideNavItems` when the items go to pages, as on most sites. It looks the same.

| | Default | With `links` |
| --- | --- | --- |
| `HeaderNavItem` | `menuitem` in a `menubar` | A link in a list |
| `HeaderNavMenu` | `menuitem` that opens a `menu` | A button with `aria-expanded` and a list of links |
| <DocKbd label="Tab" /> | One stop for the bar | Stops at each item |
| <DocKbd label="Enter" /> or <DocKbd label="Space" /> on a `HeaderNavMenu` | Opens it and moves focus to its first item | Opens it and leaves focus on the button |
| Arrow keys, <DocKbd label="Home" />, <DocKbd label="End" />, <DocKbd label="Escape" /> | See above | The same |
| Typing a character | Moves to the next item that starts with it | Nothing |

The button has `aria-current="true"` while the current page is in its list. It has no `href`, and `ref` is an `HTMLButtonElement`. Tests that look for a `menuitem` need to look for a `link` or a `button`.

`links` becomes the default in the next major version.

<FileSource src="/framed/UIShell/HeaderNavLinks" />

### Current page

Set `isSelected` on `HeaderNavItem` to mark the current page. It adds `aria-current="page"` and a persistent underline style. The same prop is available on `SideNavLink` and `SideNavMenuItem` in the side navigation section below.

```svelte
<HeaderNavItem href="/catalog" text="Catalog" isSelected />
```

### External links

Set the `icon` prop on `HeaderNavItem` to add a trailing icon after the text. For external links that open in a new tab, set `target="_blank"` and an external `href`. Use `Launch` from [carbon-icons-svelte](https://github.com/carbon-design-system/carbon-icons-svelte). The icon is decorative and inherits the link color on hover, focus, and active.

Duplicate those items in `HeaderSideNavItems` so the links stay in the side nav below the large breakpoint.

<FileSource src="/framed/UIShell/HeaderNavExternalLinks" />

### Nav item badges

Compose [BadgeIndicator](/components/BadgeIndicator) in the `badge` slot on `HeaderNavItem` to show a count or status next to the label. The badge renders inside the link, after the label and any `icon`, so a count becomes part of the link's accessible name, such as "Requests 3". In a `HeaderNavMenu` and in the side nav, the badge sits at the end of the row.

| Do | Why |
| --- | --- |
| Add visually hidden text next to a dot badge | A badge without a `count` is an empty dot, so screen readers announce nothing. Put `<span class="bx--visually-hidden">New entries</span>` in the slot with it. |
| Repeat the badge on the item in `HeaderSideNavItems` | Below the large breakpoint, the side nav renders its own copy of each item. |

<FileSource src="/framed/UIShell/HeaderNavBadges" />

### Nav item counts

Set `count` on `HeaderNavItem` to show how many things are on the page, such as "Lines 240". It has a quiet color and is part of the link's name. In a `HeaderNavMenu` it stands at the end of the row. Use a badge for a count that asks for attention.

```svelte
<HeaderNavItem href="/lines" text="Lines" count={240} />
```

### Skip to content

Pair `SkipToContent` with `Content` so keyboard users can jump past the header and navigation straight to the main content. By default `SkipToContent` links to `href="#main-content"` and `Content` renders with `id="main-content"`, so the two work together without extra configuration. Override both `href` and `id` together if you render more than one `Content` region, or need a different anchor.

## Side navigation

Pair the header with a `SideNav`. It collapses behind a hamburger menu by default and also supports responsive, fixed, and rail layouts.

### Collapsible

The hamburger menu is automatically rendered when the side nav component is used.

<FileSource src="/framed/UIShell/HeaderNav" />

### Side nav menus

Group related links behind a dropdown with `SideNavMenu`, wrapping `SideNavMenuItem` children, as shown in the "Kubernetes" menu in the example above. Set `expanded` to open the dropdown by default, and `icon` to render a leading icon on the trigger. Separate groups of items with `SideNavDivider`.

In the [rail](#rail) variant, an expanded `SideNavMenu` shows as a single row while the rail is narrow, marked as active if it holds the current page. It is open again when the rail widens on hover or focus.

A submenu opens and closes at once by default. Set `transition` to animate its height with Carbon's [collapse](/motion#collapse): `true` plays it at `moderate01` (150 ms), and options such as `{ duration: "moderate02" }` customize it. Under `prefers-reduced-motion: reduce` it jumps. To animate every submenu in an app, set `collapse` on [`Motion`](/motion#app-wide-defaults).

```svelte
<SideNavMenu text="Kubernetes" transition>
  <SideNavMenuItem href="/" text="Pods" />
</SideNavMenu>
```

### Nested menus

Nest a `SideNavMenu` inside another for deeper hierarchies. Each level's text starts 16px past its parent's.

A menu that contains the current page opens on mount, at any depth. Here, `isSelected` on "Deployments" opens "Controllers", "Workloads", and "Kubernetes".

<FileSource src="/framed/UIShell/SideNavMenuNested" />

A nested item with an icon places the icon where its siblings' text starts, as at the top level, and its children start past its own text. See "Workloads" and "Rollouts".

<FileSource src="/framed/UIShell/SideNavMenuNestedIcons" />

| Do | Why |
| --- | --- |
| Nest at most two levels below the top level | The default side nav is 256px wide. Past the third level, labels have little room before they truncate. For deeper trees, use a [resizable](#resizable) side nav. |
| Keep icons on top-level items | A nested icon adds its width to that row and to every row below it. |
| Mark the current page with `isSelected` instead of setting `expanded` | Every menu that contains the current page opens on mount. |
| Keep labels short at deep levels | Truncated labels show their full text on hover, but a scannable nav shouldn't need it. |

### Find a page

With 30 pages or more, wrap `SideNavItems` in `SideNavFilter` to put a search field above them. While there is text in it, one list of the matching pages takes the place of the nav, each with the menus it's in. The name of a menu finds all its pages.

<DocKbd label="Enter" /> opens the first page, <DocKbd label="ArrowDown" /> goes into the list, and <DocKbd label="Escape" /> clears the field. Choosing a page clears it too, and opens the menus around the page.

<FileSource src="/framed/UIShell/SideNavFilter" />

The filter reads the links in the nav, so it also finds slotted text, and items you add later. A click goes to the nav's own link, with its `on:click` handlers and your router. In a [rail](#rail), the field narrows to its icon.

### Badges

Compose a `badge` named slot into `SideNavLink`, `SideNavMenu`, or `SideNavMenuItem` to render a status or count indicator at the end of the row, such as [BadgeIndicator](/components/BadgeIndicator). For header nav items, see [Nav item badges](#nav-item-badges).

Screen readers read the badge's own text after the item's name, such as "Data 2". Set `badgeDescription` to replace it with words, such as "2 need attention".

<FileSource src="/framed/UIShell/SideNavBadge" />

### Border

A line separates the side nav from the page, since both have the same background. Set `hideBorder` to leave it out when something else separates them, such as a page with a background of its own.

<FileSource src="/framed/UIShell/SideNavHideBorder" />

### Current page

Set `isSelected` on `SideNavLink` or `SideNavMenuItem` to mark the current page — see "Dashboard" in the example above. It adds `aria-current="page"` and a persistent highlight style so the current location stays visible even while hovering other items.

A collapsed `SideNavMenu` that contains the current page, at any depth, shows the selected background and accent bar. In the [nested menus](#nested-menus) example, collapse "Kubernetes" to see it.

Set `isActive` on a `SideNavMenu` to mark it for a page the nav doesn't list, such as a detail route under a listed section.

### Sync with Breadcrumb

Derive `isSelected` and [Breadcrumb](/components/Breadcrumb)'s `isCurrentPage` from one array, so the nav and the trail always name the same page. The `SideNavMenu` that holds the selected item opens on its own.

<FileSource src="/framed/UIShell/SideNavBreadcrumbSync" />

### Large

Set `large` on `SideNavLink` or `SideNavMenu` to increase the item's height from 32px to 48px — useful for a top-level item that should stand out, or for larger touch targets. Not available on `SideNavMenuItem` (nested items). Composes with `icon` on both components.

Only the row that sets `large` grows. Its children stay 32px unless they set it too.

<FileSource src="/framed/UIShell/HeaderNavLarge" />

### Responsive

On smaller screens, header links belong in the side nav, above the regular side nav items.

Carbon hides the header nav below the large breakpoint (66rem). Duplicate those links with `HeaderSideNavItems`; its children only appear below that breakpoint. Set `hasDivider` to separate them from the regular side nav items below.

`HeaderSideNavItems` is the same menubar laid out vertically: its items are a single <DocKbd label="Tab" /> stop, <DocKbd label="ArrowDown" />/<DocKbd label="ArrowUp" /> move between them (wrapping at either end), and <DocKbd label="Home" />/<DocKbd label="End" /> and typing a character work as in the header. Because Up and Down move between items, a `HeaderNavMenu` opens with <DocKbd label="ArrowRight" /> (as well as <DocKbd label="Enter" /> or <DocKbd label="Space" />) and <DocKbd label="ArrowLeft" /> or <DocKbd label="Escape" /> closes it and returns focus to the trigger. In a right-to-left layout, the two arrows swap.

Resize the viewport to see the switch.

<FileSource src="/framed/UIShell/HeaderSideNavItems" />

### Custom expansion breakpoint

By default, the expansion breakpoint is 1056px (Carbon's [large breakpoint](/components/Breakpoint)).

Below that width the side nav is collapsed and the hamburger is shown; opening it shows the overlay. At 1056px and above the side nav is expanded and the hamburger is hidden.

Set `expansionBreakpoint` on both the header and side nav to change that threshold. For example, set it to `Infinity` to keep the overlay collapsed at every viewport size.

The header nav and `HeaderSideNavItems` switch at the same width, so the header links move into the side nav wherever the hamburger appears.

<FileSource src="/framed/UIShell/HeaderNavCustomBreakpoint" />

### Fixed

Set `fixed` on the side nav to keep it always visible, regardless of viewport width. The hamburger menu is not rendered because the side nav is not collapsible.

<FileSource src="/framed/UIShell/HeaderNavFixed" />

### Rail

Set `rail` on the side nav to use the rail variant. Open side nav menus show as a single row while the rail is narrow, and are open again when it widens.

<FileSource src="/framed/UIShell/HeaderNavRail" />

### Rail hover delay

A rail expands once the pointer rests on it for `enterDelayMs` (default `100`), so passing over it on the way to the content doesn't flash it open. It collapses `leaveDelayMs` after the pointer leaves (default `0`). Keyboard focus expands it at once, and touch never does.

This example waits `300` ms in both directions.

<FileSource src="/framed/UIShell/HeaderNavRailDelay" />

### Rail that opens with a press

Set `railTrigger="press"` to keep the rail still while the pointer or the focus passes over it. An item's name shows in a tooltip beside its icon.

| People do | Then |
| --- | --- |
| Press an icon with one page | The page opens. |
| Press an icon with a menu | The nav opens over the page, with this menu open. |
| Press outside, press <DocKbd label="Escape" />, move the focus out, or choose a page | The nav closes again. |
| Press the menu button in the header | The nav stays open beside the page. |

The menu button shows at every width, and `isOpen` is `true` while the nav stays open beside the page. To keep that choice for the next visit, store `isOpen` and pass it back. In a window below the expansion breakpoint the nav closes, and it's open again once the window is wide.

A badge is a dot on the icon while the rail is narrow. Set `badgeDescription` to say what it means.

<FileSource src="/framed/UIShell/HeaderNavRailPress" />

### Fixed rail

Combine `rail` with `fixed` to keep the rail at its narrow width even on hover, instead of temporarily expanding.

<FileSource src="/framed/UIShell/HeaderNavRailFixed" />

### Rail + large

`large` composes with `rail`, including its narrow, icon-only state.

<FileSource src="/framed/UIShell/HeaderNavRailLarge" />

### Pin toggle

`rail` is a plain bindable prop, so a consumer can flip it from a button click to let users pin a collapsed rail open (full width) or unpin it back to its narrow, hover-expand state — no dedicated pin API is needed on `SideNav` itself.

<FileSource src="/framed/UIShell/HeaderNavRailPinToggle" />

### Resizable

Set `resizable` to let the user drag the side nav's trailing edge to resize it with a mouse, pen, or touch. `width` is a bindable prop in pixels (default `256`), rendered clamped to `[minWidth, maxWidth]`, and `Content` offsets its left margin to match.

The handle is also focusable: <DocKbd label="ArrowLeft" />/<DocKbd label="ArrowRight" /> step by 16px (64px with <DocKbd label="Shift" />), <DocKbd label="Home" />/<DocKbd label="End" /> jump to `minWidth`/`maxWidth`, and double-clicking it restores the starting width. In a right-to-left layout the handle sits on the nav's left edge, and <DocKbd label="ArrowLeft" /> widens it. Customize its accessible name with `resizeHandleLabel`. Hovering highlights the handle and shows the resize cursor after `resizeEnterDelayMs` (default `150`), so passing over it on the way to the content doesn't flash it.

`bind:width` updates on every step of a drag; the `resize` event fires once the gesture ends, with the final `width`. This example persists the width with `LocalStorage`, so it survives a reload.

`resizable` has no effect when `rail` is set, since a rail's width is defined by its icon-only vs. hover-expanded state. On mobile, the overlay uses the same width, capped at the viewport width.

<FileSource src="/framed/UIShell/SideNavResizable" />

### Persisted rail and menu state

Bind `rail` and the `expanded` of a `SideNavMenu` to [LocalStorage](/components/LocalStorage), with one key for each, so a pinned nav and an open menu are still there after a reload. Leave out `isOpen`, or the nav covers a phone's page on load.

<FileSource src="/framed/UIShell/HeaderNavRailPersisted" />

### Persisted hamburger

Create a header with a persistent hamburger menu state.

<FileSource src="/framed/UIShell/PersistedHamburgerMenu" />

### Events

`SideNav` dispatches `open` and `close` when `isOpen` changes, and `click:overlay` when the mobile overlay behind the panel is clicked (just before it closes):

```svelte
<SideNav
  bind:isOpen
  on:open={() => console.log("opened")}
  on:close={() => console.log("closed")}
  on:click:overlay={() => console.log("overlay clicked")}
>
  <SideNavItems>...</SideNavItems>
</SideNav>
```

Below the breakpoint, the open side nav covers the page. A press on a link closes it, moves focus to `Content` and scrolls the page to its top. A press that opens a new tab keeps it open. To keep it open for the others too, such as beside a preview, cancel the `close` event:

```svelte
<SideNav bind:isOpen on:close={(event) => event.preventDefault()}>
  <SideNavItems>...</SideNavItems>
</SideNav>
```

`preventDefault` has no effect on the other ways to close the nav: the menu button, <DocKbd label="Escape" /> and the overlay. If your app moves focus itself after a page change, such as to the page's heading, its focus stays.

### Scroll gradient

When the side nav's content overflows, wrap `SideNavItems` in [ScrollGradient](/components/ScrollGradient) to fade its top and bottom edges as a scroll affordance, hiding each edge's gradient once it's scrolled into view. The side nav's background uses the `background` token rather than `layer`, so pass `color="background"` to match it — otherwise `ScrollGradient` fades to the wrong color.

```svelte
<SideNav fixed isOpen>
  <ScrollGradient color="background">
    <SideNavItems>
      <SideNavLink href="/dashboard" text="Dashboard" isSelected />
      <SideNavLink href="/resources" text="Resource list" />
      <SideNavLink href="/activity" text="Activity tracker" />
    </SideNavItems>
  </ScrollGradient>
</SideNav>
```

<FileSource src="/framed/UIShell/HeaderNavScrollGradient" />

## Switcher

A `HeaderAction` reveals a panel from the right edge, or [below its button](#anchored-panel).

### App switcher

The panel does not animate by default. Set `transition` to `true` for Carbon's [slide](/motion#transitions), which runs for 240 ms (`moderate02`). Pass slide parameters to customize it, for example `{ duration: "slow01" }`, or `{ fn }` to use another transition. The `HeaderAction`, `HeaderSwitcher`, and `ProfileMenu` panels all take the same prop. Under `prefers-reduced-motion: reduce` the panel opens and closes at once.

<FileSource src="/framed/UIShell/HeaderSwitcher" />

### Multiple switchers

You can mount multiple switchers and customize each button. For example, add a tooltip with `iconDescription`. Set `hideTooltip` to turn the tooltip off. The action keeps `iconDescription` as its accessible name. Press <DocKbd label="Escape" /> to hide the tooltip without moving the pointer or focus. While the action has focus and its panel is open, the same press also closes the panel. When the panel closes with focus inside it, focus returns to the action without showing the tooltip. Only one panel stays open at a time: opening a panel closes any other open `HeaderAction`, `ProfileMenu`, or `HeaderSwitcher`.

Control tooltip alignment with `tooltipAlignment`. Providing button text overrides the tooltip.

<FileSource src="/framed/UIShell/HeaderMultipleSwitcher" />

### Panel composition

Compose the panel content from `HeaderPanelLinks` and `HeaderPanelLink`, as shown in both examples above. `HeaderPanelLinks` renders the list wrapper and `HeaderPanelLink` renders each item. Group related links under a heading with `HeaderPanelGroup`, and separate groups that have no heading with a plain `HeaderPanelDivider`. The same components compose the notification and help panels in the multiple-switchers example — panel composition is not specific to the app switcher icon.

| Component | Use it for |
| :-------- | :--------- |
| `HeaderPanelGroup` | A labelled group of links. Screen readers announce the group by its label. |
| `HeaderPanelDivider` | A plain rule between links. A label passed to it is visual only, so prefer `HeaderPanelGroup` for labelled groups. |

Set `isSelected` on `HeaderPanelLink` to mark the current selection — see "Cloud console" in the app switcher example above. It adds `aria-current="page"` and a persistent highlight style, the same pattern used by `isSelected` on `HeaderNavItem`, `SideNavLink`, and `SideNavMenuItem`.

### Panel groups

`HeaderPanelGroup` wraps its links in a nested list named by `label`, so a screen reader announces "Resources, list, 2 items" instead of reading the label as another list item. The visible label and rule are hidden from assistive technology to avoid announcing the label twice. It looks the same as a `HeaderPanelDivider` followed by links. Use the `labelChildren` slot for custom label content.

```svelte
<HeaderPanelLinks>
  <HeaderPanelGroup label="Resources">
    <HeaderPanelLink href="/docs">Documentation</HeaderPanelLink>
    <HeaderPanelLink href="/status">Status page</HeaderPanelLink>
  </HeaderPanelGroup>
</HeaderPanelLinks>
```

### Panel width

The panel is 16rem wide. Set `--ccs-header-panel-width` on `HeaderUtilities`, or any other ancestor of the action, to widen it for content such as rows of text. The panel never grows past the viewport.

```svelte
<Header>
  <HeaderUtilities style="--ccs-header-panel-width: 22rem">
    <HeaderAction iconDescription="Notifications" icon={Notification}>
      <!-- Panel content -->
    </HeaderAction>
  </HeaderUtilities>
</Header>
```

| Do | Why |
| --- | --- |
| Set the property on an ancestor of the action | The panel is a sibling of the action's button, so a `style` on `HeaderAction` lands on the button and never reaches the panel. |

### Anchored panel

By default, the panel takes the whole height at the side of the window. Set `anchored` to hang it below its button, as tall as its content. It is never taller than 40rem or the window. Below 672px it is as wide as the window.

Put a `BadgeIndicator` in the `badge` slot to show a number or a dot over the icon while the panel is closed. The number becomes part of the name of the button. If `iconDescription` says it too, set `aria-hidden="true"` on the badge.

```svelte
<HeaderAction anchored iconDescription="Notifications" icon={Notification}>
  <BadgeIndicator slot="badge" count={2} />
  <!-- Panel content -->
</HeaderAction>
```

For a list of messages, use [NotificationsPanel](/components/NotificationsPanel).

### Panel items

`HeaderPanelLink` renders an anchor when `href` is set. Omit `href` for an action that does not navigate, such as switching a theme; it renders a `<button>` that is reachable with Tab and styled like the link. Set `text` instead of the default slot for a plain label, and `icon` (or the `icon` slot) to render an icon after it. Long labels wrap onto more lines while the icon keeps its size.

Within a `HeaderPanelLinks` list, ArrowUp and ArrowDown move focus between links, including across groups, and wrap at the ends. Home and End jump to the first and last link.

Activating a link closes the panel and dispatches `close` with `trigger: "select"`. Call `event.preventDefault()` in the link's `click` handler to keep the panel open. Focus returns to the panel button only if it would otherwise be lost.

<FileSource src="/framed/UIShell/HeaderPanelItems" />

### Events

`HeaderAction` dispatches `open` and `close` as the panel toggles, with `event.detail.trigger` set to `"toggle"`, `"outside-click"`, `"escape-key"`, or `"select"`. Set `preventCloseOnClickOutside` to keep the panel open when the user clicks elsewhere on the page — useful when the panel hosts its own dismiss controls.

```svelte
<HeaderAction
  bind:isOpen
  preventCloseOnClickOutside
  on:open={(event) => console.log(event.detail.trigger)}
  on:close={(event) => console.log(event.detail.trigger)}
>
  <HeaderPanelLinks>...</HeaderPanelLinks>
</HeaderAction>
```

## Search

A `HeaderSearch` adds global search to the header, with customizable result rendering. In a window narrower than 672px, the open search covers the whole header.

### Global search

Add a global search component to the header.

<FileSource src="/framed/UIShell/HeaderSearch" />

### Keyboard shortcut

Set `shortcut` to open the search from anywhere on the page, such as `"mod+k"` (<DocKbd shortcut="mod+k" /> on your platform). While closed, the search shows the keys beside its icon, or the icon alone on small screens, and announces them with `aria-keyshortcuts`. The global search above uses `mod+k`. Pass an array, such as `["mod+k", "/"]`, to open it from each; the first shows beside the icon. To do something else, such as opening a command palette, handle `on:shortcut` and call `preventDefault()`.

### Command palette

The search button dispatches a cancelable `click:button` event. Call `preventDefault()` to keep the search bar closed, for example to open a command palette instead.

```svelte
<HeaderSearch
  on:click:button={(e) => {
    e.preventDefault();
    paletteOpen = true;
  }}
/>
```

### Custom results

Override the default slot to customize each result. The slot exposes `let:result`, `let:index`, and `let:selected` for the highlighted row.

<FileSource src="/framed/UIShell/HeaderSearchSlot" />

### Customization

Set `icon` to render a different trigger icon. Use `placeholder`, `labelText`, and `closeButtonLabelText` to localize the input placeholder, the assistive field label, and the clear button label.

<FileSource src="/framed/UIShell/HeaderSearchCustom" />

### Menu slot

Use the `menu` slot to render [SearchMenu](/components/SearchMenu) items in the header. Compose `SearchMenuGroup` and `SearchMenuItem` for grouped, fuzzy-highlighted results with icons, persistent footer actions, and a `loading` skeleton state.

When the `menu` slot is present, it replaces the `results` prop. Keyboard navigation uses `role="option"`. Press <DocKbd label="Enter" /> with no selection to dispatch `submit`. Use the `noResults` slot when nothing matches. Its text and `loadingText` are read by screen readers when they appear. The `results` prop still works if you do not use `menu`.

Set `size` to `"sm"` (default), `"lg"`, or `"xl"` to control row density. Result text stays flush with the header input at every size. Pass `icon` or `iconRight` to each `SearchMenuItem`, or use the default slot with `let:segments` to highlight the query in secondary text like a description.

<FileSource src="/framed/UIShell/HeaderSearchMenu" />

### Search transition

The results menu and the `menu` slot appear and disappear at once by default. Set `transition` to slide the menu out when the search closes. `true` uses Carbon's slide (`fast02`, 110 ms), slide parameters such as `{ duration: "moderate01" }` customize it, and `{ fn }` swaps in another [transition](/motion#transitions). While the menu leaves, `aria-expanded` is already `false` and the menu takes no clicks. Under `prefers-reduced-motion: reduce` it still closes at once. `HeaderSearch` forwards `introstart`, `introend`, `outrostart`, and `outroend` from the menu. To animate every menu in an app, set `menu` on [`Motion`](/motion#app-wide-defaults).

<FileSource src="/framed/UIShell/HeaderSearchTransition" />

| Do | Why |
| --- | --- |
| Set `transition` on `HeaderSearch`, not on the items in the `menu` slot. | The slide plays on the whole menu, so the rows move together and the input stays put. |
| Keep the duration at `fast01` or `fast02`. | The menu sits under the pointer and the input. A slower slide makes the search feel stuck. |
| Finish work on `outroend`, not a timer. | The event fires when the menu is gone, and at once under reduced motion. |

### Select on focus

Set `selectTextOnFocus` to select the full value when the search bar receives focus.

```svelte
<HeaderSearch selectTextOnFocus bind:value />
```

### Debounce

Set `debounce` to delay a `search` event until typing pauses, in milliseconds — useful for fetching results (`results` or the `menu` slot) without a request per keystroke. `value` stays immediate; only `search` waits. The default `debounce` of `0` never dispatches `search`.

Selecting a result or submitting with <DocKbd label="Enter" /> cancels a pending `search` rather than also firing it. Clearing the field is always instant and also cancels a pending `search` — with the clear icon, or with <DocKbd label="Escape" /> when it clears the value (pressing <DocKbd label="Escape" /> to close an open `menu` slot, like `SearchMenu`, leaves the value and any pending `search` untouched).

### Events

`HeaderSearch` dispatches `active` and `inactive` as the search bar opens and closes, `clear` when the clear ("x") button is clicked, `select` when a result is chosen (from `results` or the `menu` slot), `submit` with the value when <DocKbd label="Enter" /> is pressed with no result selected, and `search` after the `debounce` pause (see [Debounce](#debounce)).

It also dispatches `close` — with `event.detail.trigger` set to `"escape-key"`, `"outside-click"`, `"blur"` (<DocKbd label="Tab" /> moved focus out of it), or `"select"` — whenever the search bar deactivates, whether the user dismissed it or selected a result:

```svelte
<HeaderSearch
  bind:value
  on:active={() => console.log("active")}
  on:inactive={() => console.log("inactive")}
  on:clear={() => console.log("cleared")}
  on:select={(event) => console.log(event.detail)}
  on:close={(event) => console.log(event.detail.trigger)}
/>
```

## Utilities

Add utilities to the header with header utilities. Compose [BadgeIndicator](/components/BadgeIndicator) in the badge slot on `HeaderGlobalAction`. Set `iconDescription` for screen readers.

### Icon actions

<FileSource src="/framed/UIShell/HeaderUtilities" />

### Action links

Use `HeaderActionLink` instead of `HeaderGlobalAction` when the utility is a plain link rather than a button that toggles a panel — for example, a link out to a GitHub repository. Set `icon`, `href`, and `target="_blank"` as needed; set `linkIsActive` to style it as active.

<FileSource src="/framed/UIShell/HeaderActionLink" />

### Not enough room

What doesn't fit in the header goes into a menu, so every control stays in reach on a phone and with large text. The shortcut shown beside the search icon goes first. Then `HeaderUtilities` moves actions into a "More" menu, the first ones first and `HeaderSearch` last. Set `moreText` to translate its name. While an action with a [BadgeIndicator](/components/BadgeIndicator) is in the menu, "More" has a dot and names the action, such as "More: Notifications 4", and the count is at the end of its row. If `HeaderNav` still doesn't fit, the header acts as it does in a narrow window: the links leave the bar, and the menu button opens the side nav.

| Do | Why |
| --- | --- |
| Put the most important actions last. | They stay in the header the longest. |
| Set `iconDescription` on `HeaderAction` and `HeaderGlobalAction`, and `aria-label` on `HeaderActionLink`. | It is the name in the menu. An action with no name stays in the header. |
| Repeat the `HeaderNav` links in the side nav with [HeaderSideNavItems](#responsive). | It is the only place for them while the bar is hidden. |

## Profile menu

Use `ProfileMenu` for an account menu in the header.

### Fallback avatar

When the `avatar` slot is empty, a default [UserAvatar](/components/UserAvatar) renders. The menu closes on outside click and <DocKbd label="Escape" />.

<FileSource src="/framed/UIShell/ProfileMenuDefaultAvatar" />

From the trigger, <DocKbd label="ArrowDown" />/<DocKbd label="ArrowUp" /> open the menu and move focus to the first or last `ProfileMenuItem`. Once inside, <DocKbd label="ArrowDown" />/<DocKbd label="ArrowUp" /> move between items (wrapping at either end), and <DocKbd label="Home" />/<DocKbd label="End" /> jump to the first or last item.

### Composed menu

Render the avatar with [UserAvatar](/components/UserAvatar) in the `avatar` slot, and compose the card from `ProfileMenuHeader`, `ProfileMenuList`, `ProfileMenuItem`, and `ProfileMenuDivider`.

<FileSource src="/framed/UIShell/ProfileMenuSimple" />

### With details

Add `ProfileMenuDetail` for labelled values with a trailing action, and pass an image to the avatar.

<FileSource src="/framed/UIShell/ProfileMenu" />

### Events

`ProfileMenu` dispatches `open` and `close` as the menu toggles, with `event.detail.trigger` set to `"toggle"`, `"outside-click"`, `"escape-key"`, or `"select"` (`close` only). Activating a `ProfileMenuItem` closes the menu and dispatches `close` with `trigger: "select"`. Call `event.preventDefault()` in the item's `click` handler to keep the menu open. Focus returns to the trigger only if it would otherwise be lost. Set `preventCloseOnClickOutside` to keep the menu open when the user clicks elsewhere on the page, and `transition` (`true`, or slide parameters such as `{ duration: "slow01" }`) to animate the menu open and closed. By default it does not animate.

```svelte
<ProfileMenu
  bind:isOpen
  preventCloseOnClickOutside
  on:open={(event) => console.log("opened", event.detail.trigger)}
  on:close={(event) => console.log("closed", event.detail.trigger)}
>
  <ProfileMenuList>...</ProfileMenuList>
</ProfileMenu>
```

## Account switcher

Use `HeaderSwitcher` in place of the header logo to let users switch between accounts or workspaces. The trigger shows the active account name; the chevron rotates to indicate the open state.

_Prototype — pending review._

<FileSource src="/framed/UIShell/HeaderSwitcherWorkspace" />

Compose the dropdown from [`ProfileMenuList`](#profile-menu) and `ProfileMenuItem`, as shown above. Pass an `icon` to `ProfileMenuItem` to mark the active account, and use its `avatar` slot for a leading avatar. The label truncates with an ellipsis when the name overflows the menu width, as shown by the last item.

The trigger's `text` truncates with an ellipsis past `maxWidth`, defaulting to `"10rem"`, so a long account name does not push the header wider. Set `maxWidth` to a different CSS length, or to `"none"` to let the trigger grow with the text instead.

<DocKbd label="ArrowDown" /> and <DocKbd label="ArrowUp" /> from the trigger open the menu and move focus to the first or last item. Once inside, <DocKbd label="ArrowDown" />/<DocKbd label="ArrowUp" /> move between items (wrapping at either end), <DocKbd label="Home" />/<DocKbd label="End" /> jump to the first or last item, and <DocKbd label="Escape" /> closes the menu and returns focus to the trigger.

### No avatar

Neither `HeaderSwitcher` nor `ProfileMenuItem` renders a default avatar — the `avatar` slot is empty unless you provide one. Omit it on both for a text-only trigger and menu.

<FileSource src="/framed/UIShell/HeaderSwitcherNoAvatar" />

### Without a logo

Omit `companyName` and `platformName` on `Header` to make `HeaderSwitcher` the only brand element.

<FileSource src="/framed/UIShell/HeaderSwitcherNoLogo" />

### Icon avatar

Use the `avatar` slot to render a plain icon instead of a `UserAvatar`, for example a fixed brand icon rather than a per-account photo.

<FileSource src="/framed/UIShell/HeaderSwitcherIconAvatar" />

### Many accounts

Pass the accounts as `items` for a list with a field above it. Set `search` to `matchWords`, which finds an account by any part of its name or its `description`, such as the number on an invoice. The field shows from ten items on. Set `searchThreshold` to change that. A shorter list has the focus itself, and typing jumps to a name.

`selectedId` is the current account, and the button shows its name. `recentIds` are the ones used last. Up to three of them show at the top, without the current one. The user's choice goes to the front, so bind `recentIds` to store them, for example with [LocalStorage](/components/LocalStorage).

The default slot is below the list and doesn't scroll with it. <DocKbd label="Tab" /> reaches it from the field.

<FileSource src="/framed/UIShell/HeaderSwitcherItems" />

Items with a `group` show under its name, and items with an `href` are links. A list of more than 100 draws only the rows in view.

`select` comes before `selectedId` changes, with the new `selectedId` and `selectedItem`. Cancel it to keep the current account and the menu open, for example to ask about unsaved changes first:

```svelte
<HeaderSwitcher
  {items}
  bind:selectedId
  on:select={(event) => {
    if (hasUnsavedChanges) {
      event.preventDefault();
      askToLeave(event.detail.selectedId);
    }
  }}
/>
```

Keep the page when the account changes: someone who looks at the invoices of one account wants the invoices of the other. Close an open item that the other account doesn't have.

### On a small screen

A narrow header moves its links to the side nav, and has little room for the name of an account. Put a second `HeaderSwitcher` straight in `SideNav`, above `SideNavFilter` or `SideNavItems`, and bind both to the same values. It is a row at the width of the nav and shows only where the header has no room for `HeaderNav`. `labelText` is the line above the name. Set `hideWithNav` on the one in the header to hide it there.

The list opens below the row and moves the pages down. It stays open while someone uses the pages, and closes with a choice, the row, <DocKbd label="Escape" />, or the side nav. The row isn't in a [rail](#rail). `hideWithNav` has no effect beside one, so the switcher in the header stays.

<FileSource src="/framed/UIShell/HeaderSwitcherSideNav" />

### Loading accounts

Load the accounts on `open`. Set `status` to `"loading"` or `"error"` meanwhile. An empty list shows placeholder rows, and an error a button that dispatches `retry`. Items that are there already stay.

<FileSource src="/framed/UIShell/HeaderSwitcherAsync" />

### Events

`HeaderSwitcher` dispatches `open` and `close` as the menu toggles, with `event.detail.trigger` set to `"toggle"`, `"outside-click"`, `"escape-key"`, or `"select"` (`close` only). Activating a `ProfileMenuItem` closes the menu and dispatches `close` with `trigger: "select"`; call `event.preventDefault()` in the item's `click` handler to keep it open:

```svelte
<HeaderSwitcher
  bind:isOpen
  on:open={(event) => console.log(event.detail.trigger)}
  on:close={(event) => console.log(event.detail.trigger)}
>
  <ProfileMenuList>...</ProfileMenuList>
</HeaderSwitcher>
```

## Focus mode

Set `focusMode` to `true` on the header to give the content the whole window: the header, the side navigation and a `BottomNav` move out of view. Add a toggle as the last action in the header. A button takes its place in the top corner while the header is away, and ends focus mode with a click or with `focusModeShortcut`, <DocKbd label="Ctrl" />+<DocKbd label="." /> or <DocKbd label="⌘" />+<DocKbd label="." /> by default. Use one header on the page.

<FileSource src="/framed/UIShell/HeaderFocusMode" />

The header and side navigation slide back over the content, without moving it, while the pointer rests at the top or inline-start edge of the window, or keyboard focus is inside them. An open menu keeps them there. The first <DocKbd label="Tab" /> still reaches the skip link. A touch screen has no edge to rest at, so it has only the button.

<DocKbd label="Escape" /> takes one step at a time: it closes an open menu, then hides the header again, then ends focus mode. In a text field, an editor or a modal dialog it keeps its own use. The header dispatches `focus-mode:change` before Escape or the button ends focus mode, with `event.detail.trigger` set to `"escape-key"` or `"close-button"`. Call `preventDefault()` to keep it on.

The example keeps the choice in `SessionStorage`, so it lasts until the tab is closed.

| Do | Why |
| --- | --- |
| Give the toggle the shortcut in `focusModeShortcut`. | The same keys then turn focus mode on and off. |
| Leave sticky bars at their default offsets. | A sticky `Toolbar`, a `stickyOffset="stack"` bar and a `SidePanel` move up to the top while the header is away. |
| Keep a `ShellBanner` for notices the user must not miss. | It stays in focus mode, and the header slides back under it. |

## Integrations

The UI Shell coordinates body scroll locking and notifications with other components.

### Modal

Opening a modal while the mobile side nav overlay is also open keeps body scroll locked until both close. The lock is ref-counted across components.

<FileSource src="/framed/UIShell/HeaderWithModal" />

### Toast notification

Integrate toasts with the UI Shell. This example triggers a toast, which appears in the top right corner, below the header.

<FileSource src="/framed/UIShell/HeaderWithToast" />

## Shell banner

Show an app-wide state, such as staging or an incident, with a [ShellBanner](/components/ShellBanner). An `"above-header"` banner moves the header, side navigation, header panels and content down by its height through the `--ccs-shell-offset` custom property.

## Sub header

Keep the name, the pages and the actions of the one item that is open, such as an order, under the header with a [SubHeader](/components/SubHeader).

## Bottom nav

In an app where three or four pages do most of the work, keep them at the bottom of a phone with a [BottomNav](/components/BottomNav). Its "More" button takes the place of the header's menu button there.

## Contained

By default the shell spans the window: the header and side nav are fixed to it, and `Content` scrolls with the page. Wrap the shell in `UIShellContainer` to place it inside a box, such as a product preview in documentation, an app embedded in another app, or a pane in a split view.

The shell then goes by the container's width, not the window's, so its side nav collapses behind the menu button when the container is narrower than `expansionBreakpoint`. Each container keeps its own open, collapsed and mobile state, so several shells can share a page.

<FileSource src="/framed/UIShell/UIShellContained" />

Set `height` to a CSS length, or a number of pixels, to scroll `Content` below the header. Without it, the container grows with its content.

`Content` renders a `div` there, since the page has its own `main`, with an id of its own that `SkipToContent` links to. `Breakpoint` and `breakpointObserver` inside the container report the container's size.

### Contained in another theme

Put the container in a [ThemeZone](/components/ThemeZone) for a dark app on a light page, or the same app in two themes side by side.

<FileSource src="/framed/UIShell/UIShellContainedTheme" />

### Expand to the window

Bind `expanded` to fill the window with the shell, over the page and its own shell. It is the same shell, so its open nav, scroll position and focus carry over. The page behind it doesn't scroll until `expanded` is `false` again.

<FileSource src="/framed/UIShell/UIShellContainedExpand" />

The container clips what its shell draws, so a `Modal` inside it covers the container, not the window. To cover the window, render the modal outside the container, or expand the shell first. Focus mode and `BottomNav` are for a shell that spans the window.

## Classic theme

Before version 0.105.0, the UI Shell defaulted to a mixed theme: **Gray 100** header and **White** side navigation. Now it follows the active theme (`white`, `g10`, `g80`, `g90`, `g100`).

Set `theme="classic"` on both the header and side nav for the classic look: **Gray 100** header and **White** side navigation, independent of the global theme. The classic theme requires **carbon-components-svelte/css/all.css** because it relies on CSS custom properties.

```css
import "carbon-components-svelte/css/all.css";
```

<FileSource src="/framed/UIShell/HeaderNavClassic" />
