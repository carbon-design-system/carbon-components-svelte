---
title: Gallery
layout: guide
description: "A recipe for a gallery: find a picture, see its details beside the tiles, and go from one picture to the next, with each step in the browser's history."
keywords: ["gallery", "pictures", "images", "assets", "media library", "details", "side panel", "tiles"]
---

## Try it

Which picture do you use for a frozen pipe, and where is it used already?

<FileSource src="/framed/Gallery/Gallery" app />

| State | How to see it |
| --- | --- |
| An open picture that the search doesn't find | Open "Frozen pipe", then search for "car" |
| Nothing found | Search for "zebra" |
| A picture that isn't used yet | Open "Delivery" |
| A picture that isn't there | Open the example in a new tab and add `?picture=gone` to its address |
| A slow answer | Run `sessionStorage.delay = 3000` in the console of the example, then reload it |
| A failed request | Open the example in a new tab, run `sessionStorage.delay = 9000` in its console, reload it, and turn off the network in your browser's developer tools before the pictures come |

## The parts

| On the page | Made with |
| --- | --- |
| The pictures | [TileGrid](/components/TileGrid#current-tile) with `currentId` |
| The details | [SidePanel](/components/SidePanel) with `slideIn`, so that the gallery stays in use. On a phone it covers the page |
| Previous and Next | Two [Buttons](/components/Button) in the `headerActions` slot of the panel |
| The search | [Search](/components/Search) and a [Dropdown](/components/Dropdown) |
| The file | `downloadFile` with the picture's own markup |
| The address | Use your router |

There is no `Gallery` component. The pictures, the topics and the requests come from your app, so copy the example and edit it.

## The gallery

| Case | Rule |
| --- | --- |
| The search | It also finds the places that use a picture, such as "winter". |
| While somebody types | The pictures follow at once. The address waits until the typing stops, and doesn't add a step for Back. |
| The panel opens | The tiles get fewer columns and move, so the open one scrolls into view. |
| Another picture | Press its tile. Nobody has to close the panel first. |

## The details

| Case | Rule |
| --- | --- |
| The order | The picture comes first, large. Then what it is, and where it is used already. |
| Previous and Next | They follow the order of the tiles, only through the results, and stop at the ends. |
| The place in the gallery | It counts the results: "4 of 12". |
| The search no longer finds the open picture | The panel stays and says so, with "Clear search" beside it. |
| Back | Each picture is a step, and so is Close, as people go back to one they saw before. In an [audit log](/audit-log#the-details) they read on, so there Back closes the details. |
| Close | The focus goes to the tile of the last picture, not of the first. |
| A link to a picture | It opens the picture, also when the filters don't find it. |
