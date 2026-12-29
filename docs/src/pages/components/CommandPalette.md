---
components: ["CommandPalette"]
description: Command palette is one search for pages, commands and resources, opened from the header or with a shortcut.
keywords: ["cmdk", "spotlight", "quick actions"]
---

## Basic

Set `groups` to what people can search, in the order shown. Each group has a `label` and its `items`. Every word typed must be found in an item's `text` or `keywords`, in any order. Accents and case don't count, and when nothing fits, the palette offers names with a typing mistake.

`shortcut` opens and closes the palette. An item's own `shortcut` is only shown, so bind it in the app, for example with `onShortcut`.

While nothing is typed, `recent` is on top. The palette doesn't remember items itself: add them on `select`.

<FileSource src="/framed/CommandPalette/CommandPalette" />

<DocKbd label="Up" /> and <DocKbd label="Down" /> move, <DocKbd label="Page Up" /> and <DocKbd label="Page Down" /> move by five, <DocKbd label="Enter" /> chooses, and <DocKbd label="Escape" /> closes. With a `prefix`, such as `">"`, a group is listed alone and whole once someone types that character first.

The palette closes after `select`. Call `event.preventDefault()` to keep it open.

## In a header

Open the palette from a search button in the header. On a phone it fills the window and ends above the on-screen keyboard. An item with an `href` is a link, so it opens in a new tab with Ctrl or Cmd held. For a field with results below it, use [HeaderSearch](/components/UIShell#global-search).

<FileSource src="/framed/CommandPalette/CommandPaletteHeader" />

## Ask for one more thing

A command can need one more choice, such as which instance to restart. Give it a `step` with a `placeholder` and `items`, or `load`. The command then ends in "…", and `select` fires with both: the command as `item`, and the choice as `step`. <DocKbd label="Backspace" /> in the empty field, or <DocKbd label="Escape" />, goes back to what was typed. There is one step at most: use a form for more.

A command that deletes should open its question first, as "Delete an instance" does here. The palette hands the focus over.

<FileSource src="/framed/CommandPalette/CommandPaletteStep" />

## Results from a server

Use `load` in place of `items`. It gets what is typed and an `AbortSignal`, once typing pauses, and returns the items, or `{ items, total }` when there are more. A newer search aborts the older one.

Gray rows keep the place of results on their way, and the palette has one height, so nothing moves when they arrive. For the same reason, groups below wait for the ones that load, so put those last. When a search fails, the group says so and offers to try again.

A group shows up to five items. Set `limit` for more. Below them, "All 24 resources" fires `view:all`: go to the page with all results. For a group with no such page, set `limit` to `Infinity`. Use the `noResults` slot for what to do when nothing is found.

<FileSource src="/framed/CommandPalette/CommandPaletteLoad" />
