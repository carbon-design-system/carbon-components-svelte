---
title: App frame
layout: guide
description: "How the header, the navigation, a list and its details work together, in whole apps to try."
---

## Which navigation

Count the pages that people move between, not the ones behind a button.

| Pages | Use |
| --- | --- |
| 1 | No links |
| 2 to 6 | Links in the header: [HeaderNav](/components/UIShell#header) with `links` |
| 7 or more | A [side nav](/components/UIShell#side-navigation) |

A side nav can have two additions: groups from 9 pages on, and [a field to find a page](/components/UIShell#find-a-page) from 30 on.

Below 1056 px the side nav moves behind a menu button. Repeat the links of the header in it with `HeaderSideNavItems`, because the header has no room for them there.

## A cloud console

Switch the account in the header. Find "backups" in the side nav, or press <DocKbd label="Ctrl" /> <DocKbd label="K" /> (<DocKbd label="Command" /> on a Mac) in the app. Open an instance, then go back.

<FileSource src="/framed/AppFrame/Console" app />

| Part | Rule |
| --- | --- |
| Account | It changes everything on the page, so it is a place: a [HeaderSwitcher](/components/UIShell) in the header, and in the side nav on a phone. Another account opens the list, not an instance that it doesn't have. |
| Region | It narrows one list, so it is a filter above that list. The rest of the console stays as it is. |
| Number beside a page | How many there are, in plain text. Keep a red badge for what somebody has to do now. |
| Menu or panel | A menu is for up to eight actions, such as those of the profile. A panel is for things to read, such as notifications. |
| Main action | One primary button in the page header. On a phone it stays, and the others move into the menu. |

## A service desk

Open "Without an owner" and remove the filter "Owner". Then choose two other filters, and use the browser's Back: both are gone in one step. Answer a request with "Send and solve".

<FileSource src="/framed/AppFrame/ServiceDesk" app />

### Saved filters

The first four pages of the side nav are one list with other filters. The nav marks the one that fits the filters in use, however people got there, and none if no one fits.

Here a red badge is right: a request without an owner waits for somebody, and goes away once it has one.

### Filters in the address

| Change | Address |
| --- | --- |
| The button of the [FilterPanel](/components/FilterPanel), or a removed filter | One new step in the history, so that Back undoes it as a whole. Set `mode="batch"` for that |
| Typing in the search field | Changes the address in place, without a step |
| A saved filter | Its name only, such as `?page=waiting` |
| Other filters | Written out with [filtersToSearchParams](/components/FilterPanel#filters-in-the-address) |
| The open request | A step of its own, so that Back closes it. See [ListDetail](/components/ListDetail#the-browsers-back) |

`createAddress` in both examples stands in for your router. In SvelteKit, use `page.url` and `goto`, with `replaceState` while somebody types.

### List and details

[ListDetail](/components/ListDetail) shows both side by side where there is room. Where there isn't, the details take the page: the example hides the page header and the filters, and a button leads back to the list. A solved request stays open, so that "Reopen" is at hand.

## A room booking

Four pages, so the header holds all of them and there is no side nav. On a phone they move behind the menu button, in a `SideNav` that the example only renders there. Book a room, then cancel it.

<FileSource src="/framed/AppFrame/RoomBooking" app />

The button you press is gone afterwards, so the focus moves to what took its place: "Booked", or the title of the page.

## Search results

A [CommandPalette](/components/CommandPalette) is for going to a page whose name you know. This page is for the rest: too many results for a menu, or ones to compare. In the console, type "billing" in the search of the header, and choose "All results for billing".

The side nav is left out here. Search for "invoice", choose a kind, open a result and go back.

<FileSource src="/framed/AppFrame/SearchResults" app />

| Part | Rule |
| --- | --- |
| Kinds | [Tabs as page links](/components/Tabs#page-navigation), each with its count, so people see where the results are before they choose. |
| One result | Its name is the link. Below it are a line that says what it is, where it is, and when it changed. |
| Reason | The words that match are bold, in the name and in the line below it. |
| Address | The words, the kind, the order and the page. A new search starts at "All" and page 1. |
| Nothing found | Say what to try next, and that a role can hide results. |

## More

The rules behind these apps, such as where the focus goes, are in the section "App frame" of the [component guidelines](https://github.com/carbon-design-system/carbon-components-svelte/blob/master/contributing/component-guidelines.md#app-frame).
