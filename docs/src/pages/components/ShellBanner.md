---
components: ["ShellBanner"]
description: Shell banners show an app-wide state, such as staging, impersonation, an incident, or being offline, above the UI Shell header or at the top of the page content.
keywords: ["announcement"]
---

<script>
  import {
    Link,
    NotificationActionButton,
    ShellBanner,
    Stack,
  } from "carbon-components-svelte";
</script>

## Basic

Place a `ShellBanner` with `placement="above-header"` next to the [UI Shell](/components/UIShell) header. It is fixed to the top of the viewport and moves the header, side navigation, header panels, `Content` and the default [NotificationQueue](/components/NotificationQueue) position down by its own height. Open the example in a new tab to try it.

<FileSource src="/framed/ShellBanner/ShellBannerAboveHeader" />

The banner publishes its height as the `--ccs-shell-offset` custom property on `<html>`, and everything that is fixed to the top reads it. Use it for anything of your own that is fixed under the header:

```css
.toolbar {
  position: fixed;
  top: calc(var(--ccs-shell-offset, 0px) + 3rem);
}
```

Mount one above-header banner per page. Each one writes `--ccs-shell-offset`, and the last one mounted wins. For more than one message, set [`items`](#more-than-one-message).

## Placement

Set `placement` to choose where the banner sits.

| Use case | Placement | Dismissible |
| :-- | :-- | :-- |
| Staging or sandbox environment | `"above-header"` | No |
| Impersonation | `"above-header"` | No, it has an exit action |
| Offline or reconnecting | `"above-header"` | No |
| Incident or degraded service | `"content"` | Yes |
| Maintenance window | `"content"` | Yes |
| Announcement of a release | `"above-header"` | Yes, with `dismissId` |

### Above the header

`"above-header"` is the banner for something that applies to the whole app and that people should see on every page. Put it after the `Header` in the markup. It is fixed, so it still draws on top, and the skip link in the header stays the first <DocKbd label="Tab" /> stop.

### Content

`"content"` is the default. Render the banner as the first child of `Content`. Because it sits inside `Content`, it follows the side navigation's width in every mode, including the rail, a resizable nav, a collapsed nav, and right-to-left text. It bleeds across the content's 2rem padding so it sits flush under the header, which assumes the default padding.

### Sticky

Set `sticky` to keep a `"content"` banner under the header while the page scrolls. It also stays under an above-header banner, and the bars that stack, such as a `PageHeader` with `stickyOffset="stack"`, stay under it.

<FileSource src="/framed/ShellBanner/ShellBannerContent" />

## Variants

### Kinds

Set `kind` to match the message. The status icon has a label, such as "Warning", so screen readers convey the kind without color. Set `statusIconDescription` to change or translate it.

<Stack gap={5}>
  <ShellBanner kind="info" title="This is the staging environment." />
  <ShellBanner kind="warning" title="Billing is read-only on Saturday." />
  <ShellBanner kind="success" title="All systems are operational." />
  <ShellBanner kind="error" title="Some API requests are failing." />
</Stack>

### Thin

Set `thin` for a 4px strip in the kind's color, with the kind's icon and the title in a tab that hangs below it. It suits a quiet reminder, such as the environment name. Give it a `title`, because the icon says the kind but not what the strip means. A thin banner has no subtitle or actions. The tab sits over the header's center, so keep that area of the header free of controls.

<Stack gap={9}>
  <ShellBanner thin kind="warning" title="Staging" />
  <ShellBanner thin kind="info" title="Sandbox" dismissible />
</Stack>

### Low contrast

Banners are low contrast by default. Set `lowContrast` to `false` for the high contrast variant, for a banner that has to stand out.

<Stack gap={5}>
  <ShellBanner lowContrast={false} kind="error" title="You are offline." />
  <ShellBanner lowContrast={false} kind="warning" title="Maintenance starts in 10 minutes." />
</Stack>

## Content

Use `subtitle` for a longer explanation under the title. Use the `titleChildren` and `subtitleChildren` slots for text with markup, such as a link, and the default slot for more content under the subtitle.

<ShellBanner kind="warning" label="Maintenance">
  <svelte:fragment slot="titleChildren">Maintenance on Saturday, 02:00 to 04:00 UTC.</svelte:fragment>
  <svelte:fragment slot="subtitleChildren">
    Billing is read-only meanwhile. <Link href="#status" inline>View the status page</Link>
  </svelte:fragment>
</ShellBanner>

## Actions

Add a `NotificationActionButton` in the `actions` slot. The banner's title describes the button for screen readers, with no extra setup. <DocKbd label="Tab" /> moves to the banner's actions, then to its close button. There is no arrow key navigation, and <DocKbd label="Escape" /> does nothing: a banner is not a dialog.

<ShellBanner kind="warning-alt" title="Viewing as jane@acme.com." subtitle="This session is read only.">
  <svelte:fragment slot="actions">
    <NotificationActionButton>Exit</NotificationActionButton>
  </svelte:fragment>
</ShellBanner>

## Overflow

From 42rem up, an above-header banner is one line: long text is cut with an ellipsis, and the whole of it is in the `title` attribute, so keep the text short. On a narrower screen the text wraps and the actions go below it. A `"content"` banner wraps its text, and its action moves under the text in a narrow banner instead of squeezing it.

<ShellBanner kind="info" title="Read-only mode is on for every workspace in the eu-de region while the storage migration finishes." subtitle="Edits made before 14:00 UTC are kept." />

## More than one message

Set `items` when several things can be true at once, such as a slow region and planned maintenance. The banner shows the worst: an error, then a warning, then information, then success. Two of the same kind keep their order. A button says how many others there are and opens them below, and the header moves down with them. Set `moreText` to translate it.

<FileSource src="/framed/ShellBanner/ShellBannerItems" />

Each item has its own `kind`, `title` and `subtitle`, and can have its own `dismissible` and `dismissId`. The `actions` slot renders in each banner, with its `item`. When somebody closes an item, the next one takes its place, and `close` has the item in `event.detail.item`. An item without a `dismissId` stays closed until it leaves `items`, or until the page loads again.

With `announce`, each item that is added while the page is open is announced once. `thin` has no effect with `items`.

## Dismissible

Set `dismissible` to show a close button, and `closeButtonDescription` to change its accessible name. Closing dispatches a cancelable `close` event, so a handler can keep the banner open with `event.preventDefault()`. Bind `open` to close or reopen the banner from your own code.

When a mouse closes the banner, `open` turns `false` at once, but the empty banner keeps its space until the pointer leaves it or the page scrolls. The shell and the content then move up. Otherwise the header, or the content, would move under the pointer, and a second click would land on whatever moved there. A keyboard or touch close removes the space at once.

Give the banner a `dismissId` to remember the dismissal in `localStorage`, under the key `ccs-shell-banner:{dismissId}`. It stays closed on later visits and in other tabs until the id changes, so give each announcement its own id.

When the close button holds focus, closing moves focus back to the element that had it before, or to `Content` when that takes focus.

<FileSource src="/framed/ShellBanner/ShellBannerDismissible" />

## Announcements

A banner that is there when the page loads is part of the page, so it is a labeled region, not a live region. Set `announce` for a banner that appears while the page is open, such as going offline. When it opens, its kind and text go to the shared announcer, and screen readers say them politely. The banner itself stays a plain region, so its text is not read again when it is re-rendered. A banner never uses `role="alert"`.

Set `label` to name the region for screen readers. The default is "Site announcement".

<FileSource src="/framed/ShellBanner/ShellBannerAnnounce" />

## Server rendering

The server markup reserves 2.5rem for an above-header banner, or 0.25rem for a thin one, before the page measures the banner, so the layout does not shift when the page loads. Text that wraps on a phone needs more, and moves the page once.

The server cannot read `localStorage`. A banner dismissed through `dismissId` is in the server markup, and closes once the page mounts, so it flashes for one frame. To avoid that, read a cookie on the server and set `open` to `false`.

## Events

| Event | Fires when | `event.detail` |
| :-- | :-- | :-- |
| `close` | The close button is clicked. Cancelable: `preventDefault()` keeps the banner open. Setting `open` yourself doesn't fire it. | `dismissId`, and `item` with `items` |

## Usage

| Use | When |
| :-- | :-- |
| ShellBanner | A state applies to the whole app or session, such as an environment, impersonation, an incident or being offline. |
| [InlineNotification](/components/InlineNotification) | The message is about one page, section or task. |
| [ToastNotification](/components/ToastNotification) | The message confirms an action and can go away on its own. |
| [SelectionBar](/components/SelectionBar) | The bar acts on a selection the user made. |

The [messages guide](/messages) says which one to use for other cases.

| Do | Why |
| :-- | :-- |
| Set `announce` only on a banner that appears after load | A banner at load would be read before the page, on every page |
| Give each banner a `label` that says what it is | Screen reader users list landmarks by name |
| Set a `title` on a `thin` banner | The strip's color is not a text alternative |
| Mount one `"above-header"` banner, and give it `items` for more messages | Each one writes the shell offset |
| Give a persistent announcement a `dismissId` | A new `dismissId` brings it back for the next announcement |
