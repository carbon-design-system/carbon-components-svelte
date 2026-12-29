---
components: ["ImageViewer"]
description: Image viewer gives scans, photos and plans a closer look, with zoom, moving, a map of what is in view, and marks for the places that matter.
keywords: ["lightbox", "gallery"]
---

<script>
  import { Button, ImageViewer, Stack } from "carbon-components-svelte";
  import { check } from "../../image-viewer-samples";

  const december = check("0004127", "Dec 14", "four hundred eighty", "480.00");
  const november = check("0004119", "Nov 3", "one hundred sixty-five", "165.00", 1);

  /** @type {{ id: string; text: string; x: number; y: number; width: number; height: number; kind?: "error" }[]} */
  const marks = [
    { id: "words", text: "Amount in words", x: 0.12, y: 0.24, width: 0.48, height: 0.12 },
    { id: "sum", text: "Amount", x: 0.655, y: 0.2, width: 0.26, height: 0.15, kind: "error" },
  ];

  let view = { x: 0.5, y: 0.5, zoom: 1 };
  let both = { x: 0.785, y: 0.275, zoom: 8 };
</script>

## Basic

Set `src` and `alt`. At 100% the whole picture is in view, and a map shows what part is once you zoom in. Set `hideMap` to leave it out.

Drag to move. Pinch, or hold Ctrl or Cmd and turn the wheel, to zoom. The plain wheel scrolls the page. While the picture has the focus, the arrow keys move, with Shift by half a frame, plus and minus zoom, and 0 shows the whole picture.

<ImageViewer src={december} alt="Check no. 0004127" />

To show two versions of one picture over each other, use [ImageCompare](/components/ImageCompare). To show a picture while it loads, use [ImageLoader](/components/ImageLoader).

## Marks

Set `marks` to the places that matter, as shares of the picture, so they hold for a larger file too. Lines keep their width at any zoom. A mark of the kind `"error"` is also thicker.

Pressing a mark goes there and fires `select`. A mark that gets the focus by key moves into view. Screen readers read the marks as a list, each with its `text`.

<ImageViewer src={december} alt="Check no. 0004127" {marks} />

## Go to a place

`view` is the point in the middle and the zoom. Bind to it, and set it from anywhere on the page. The `actions` slot has room for buttons at the end of the bar.

<ImageViewer src={december} alt="Check no. 0004127" bind:view>
  <Button
    slot="actions"
    kind="ghost"
    size="small"
    on:click={() => {
      view = { x: 0.785, y: 0.275, zoom: 3 };
    }}>Show the amount</Button
  >
</ImageViewer>

## Side by side

Viewers bound to the same `view` move together. Set `hideToolbar` on all but the first.

<Stack>
  <ImageViewer
    src={december}
    alt="Check no. 0004127"
    ratio="4x1"
    maxZoom={16}
    hideMap
    bind:view={both}
  />
  <ImageViewer
    src={november}
    alt="Check no. 0004119"
    ratio="4x1"
    maxZoom={16}
    hideToolbar
    hideMap
    bind:view={both}
  />
</Stack>

## Shape and largest zoom

The frame is 16 by 9. Set `ratio` for another shape, and `maxZoom` for how far one can zoom, 8 times by default.

<ImageViewer src={december} alt="Check no. 0004127" ratio="2x1" maxZoom={3} />
