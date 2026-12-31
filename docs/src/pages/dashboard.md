---
title: Dashboard
layout: guide
description: "Build a page of charts and numbers: what each tile shows while it loads, fails or has nothing to show, and how readers arrange the page."
---

## Every state of a tile

Each tile loads by itself, so that one failure doesn't take the page with it. Press "Retry" and "Load again".

<FileSource src="/framed/Dashboard/DashboardStates" />

The page is a [DashboardGrid](/components/DashboardGrid) of [KpiCard](/components/KpiCard) and [Card](/components/Card). The `load` function stands in for your request.

| State | Show |
| --- | --- |
| Loading | A skeleton as large as the content. `KpiCard` has `loading`. |
| Failed | What happened, with "Retry" in the tile. [EmptyState](/components/EmptyState) has `kind="error"`, and `KpiCard` has `error` and a slot for the button. |
| Nothing to show | The answer in words, such as "Nothing returned today". "No data yet" sounds like a fault. |
| No access | `kind="permission"`, with a button to request access if your app has that. |
| Old data | Keep the chart. Say above it when the data is from, and offer to load it again. |

Give the body of the cards one height for all of these states, so that nothing jumps when a tile has loaded.

## A page the reader arranges

Press "Edit". Drag a tile, or open the menu of its handle. Then add a tile, undo a few steps, and save.

<FileSource src="/framed/Dashboard/DashboardEdit" />

| Moment | Rule |
| --- | --- |
| Edit | Keep the bar as high as before, so that nothing on the page moves. Keep it in view below the header. |
| A change | Record it with [createHistory](/components/History). Undo brings a removed tile back, so don't ask before removing one. |
| Add a tile | List only the tiles that aren't on the page. Put the new one at the end, and call `focusTile`. |
| No tiles left | Show an [EmptyState](/components/EmptyState) with a button that adds one. |
| Save | Disable the button without changes. Compare with the saved page, so that a change that was undone doesn't count. |
| Other people use the page | Say how many while editing, and ask before saving. For a page of the reader's own, save at once. |
| Cancel | Go back to the saved page. |
| Afterwards | Move the focus to "Edit", since "Save" and "Cancel" are gone. |

Store the `id` and the `width` of each tile, in order. The name and the content come from your app, so that a new version of a tile reaches every page.
