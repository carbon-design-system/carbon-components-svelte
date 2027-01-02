---
title: Audit log
layout: guide
description: "A recipe for a log of who did what: a sentence for each event, filters in the address, details beside the list, and an export of everything the filters find."
keywords: ["activity", "history", "events", "server table", "compliance"]
---

## Try it

Somebody gave a role the right to release payments. Find out who did it, and what else they did that week.

<FileSource src="/framed/AuditLog/AuditLog" app />

| State | How to see it |
| --- | --- |
| New events | Wait ten seconds |
| A slow answer | Run `sessionStorage.delay = 3000` in the console of the example |
| A failed request | Turn off the network in your browser's developer tools, then go to the next page or export |
| An event that isn't there | Open the example in a new tab and add `?event=1` to its address |

## The parts

| On the page | Made with |
| --- | --- |
| The time | [TimeRangePicker](/components/TimeRangePicker) with `min`, so that nobody asks for days that are gone |
| The list | [DataTable](/components/DataTable) with `externalSort` and `loading`, and [Pagination](/components/Pagination) |
| The details | [ListDetail](/components/ListDetail) with the `ids` of the page |
| Old and new values | [ValueChange](/components/ValueChange) in a [DescriptionList](/components/DescriptionList) |
| The export | [ToolbarExport](/components/DataTable#export-menu) with `rows` as a function, `toCsv` and `downloadFile` |
| The address | `queryParam` with `addHistory` for the open event. For the filters, use your router |

There is no `AuditLog` component. The events, the kinds and the requests come from your app, so copy the example and edit it.

## The list

| Case | Rule |
| --- | --- |
| An event | One sentence: who did what to which thing. The code of the event is in the details. |
| A refused try | It is an event too. Say "tried to", and mark it with a word, not only with a color. |
| The time | The reader's own. Name the zone once, beside the count. |
| How long events are kept | Say it once, in the header. |
| New events | Offer them: "Show 3 new". Rows that move by themselves get lost. Only the first page, sorted by newest, can have any. |
| A failed request | The old rows stay, with "Try again" above them. |
| No events | Name the filter to leave out, and how many events there are then. When no single filter helps, offer the whole log. |

## The details

| Case | Rule |
| --- | --- |
| The order | What changed comes first, in words: "Viewer" to "Editor". The raw data is folded, and last. |
| The time | The reader's own, and UTC. |
| The place in the list | It counts all pages: "28 of 1,300". Next stops at the end of a page. |
| Back | It closes the details, however many events were open. |
| A link to an event | It opens the event, also when the filters don't find it. |
| An event that is gone | The server can't tell an old event from one that never was, so one text says both. |

## The export

| Case | Rule |
| --- | --- |
| What is in it | Everything the filters find, not only the page. The button says how many. |
| The time | UTC, so that two people get the same file. |
| Names that start with `+` or `=` | `toCsv` keeps a spreadsheet from running them as a formula. |
| Too many for one request | Say what the limit is, and make the file on the server. Never leave out events without a word. |

Write the log on the server, and let nobody change it, not even an admin.
