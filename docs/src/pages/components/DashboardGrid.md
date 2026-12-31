---
components: ["DashboardGrid"]
description: A dashboard grid lays out tiles in rows. Readers can move a tile, change its width, or remove it.
keywords: ["dashboard", "tiles", "widgets", "layout", "drag and drop", "arrange", "customize"]
---

## Default

Each tile has a `width` in quarters of the page, and the default slot has what it shows. Tiles stand in the order of `tiles`. A tile that doesn't fit in the rest of a row starts the next one, and the tiles of a row have one height.

While `editing`, a mouse drags the whole tile, and a finger drags its handle. The handle also opens a menu that moves, resizes and removes the tile, which is the way with a keyboard. Nothing moves before the drop: a line shows where the tile will stand. The content of the tiles doesn't react meanwhile.

The grid doesn't change `tiles`. Set them to the ones in the `change` event.

<FileSource src="/framed/DashboardGrid/DashboardGrid" />

For a whole page with undo, new tiles and saving, and for tiles that load or fail, see [Dashboard](/dashboard).

### Narrow pages

The grid goes by its own width, not the window's. From 66rem it has four columns. From 42rem it has two: a quarter takes one of them and every other width takes both. Below that, each tile takes the full width, and the menu leaves the widths out.

### A new tile

Add the tile to `tiles`, then call `focusTile` with its `id`. The page scrolls to the tile, and its handle gets the focus.

### Without `editing`

The grid is a list with a CSS layout. It has no handles, needs no script, and the server renders its final layout.

## Which component to use

| To show | Use |
| :-- | :-- |
| Charts and numbers that the reader arranges | DashboardGrid |
| A gallery of images or icons | [TileGrid](/components/TileGrid) |
| Items that go through stages | [Board](/components/Board) |
| The columns of a page | [Grid](/components/Grid) |
