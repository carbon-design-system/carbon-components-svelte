---
components: ["BottomNav", "BottomNavLink"]
description: A bottom nav keeps the three or four most used pages of an app at the bottom of a phone, and opens the side navigation for the rest.
---

## Basic

A bottom nav is for an app where three or four pages do most of the work. In a console with many pages, the menu button of the [UI Shell](/components/UIShell) header is enough.

Place `BottomNav` after `Content` and bind the same `isSideNavOpen` as on the `Header`. It shows below 672px. There, its "More" button takes the place of the menu button and opens the side nav. Open the example in a new tab and make the window narrow.

<FileSource src="/framed/BottomNav/BottomNav" />

## Pages

Use three or four links, with one short word each. Every page in the bar should be in the side nav too: above 672px the bar is gone. Set `isSelected` on the link of the current page.

## Badge

Set `badge` to a number that asks somebody to do something, such as open requests, and not to a total. A number above 99 shows as "99+". Set `badgeDescription` to say what the number means to a screen reader.

```svelte
<BottomNavLink
  href="/access"
  icon={Security}
  text="Access"
  badge={2}
  badgeDescription="2 open requests"
/>
```

## Small screens and large text

- The bar is 56px high and stays above the line at the bottom of an iPhone. For that, the page needs `viewport-fit=cover` in its `viewport` meta tag.
- On a phone that lies on its side, the bar is at the end of the page and scrolls with it.
- When the names don't fit, the longest ones are cut. "More" stays in the window.
- When text is so large that five names don't fit, only the icons show. Screen readers still read the names.

A [NotificationQueue](/components/NotificationQueue) with a bottom `position` covers the bar. Set its `offsetBottom` to keep it above, or use a top position.

## Accessibility

The bar is a `nav` landmark. Set `ariaLabel` to tell it apart from the side nav. It comes after the content in the reading order. "More" moves focus to the button that closes the side nav, and closing it moves focus back.

## Translation

Set `ariaLabel` and `moreText` to translate the bar.

```svelte
<BottomNav bind:isSideNavOpen ariaLabel="Hauptseiten" moreText="Mehr">
  <BottomNavLink href="/" icon={Dashboard} text="Übersicht" isSelected />
</BottomNav>
```
