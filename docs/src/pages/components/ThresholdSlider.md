---
components: ["ThresholdSlider"]
description: Threshold slider sets a limit over the cases it divides, so what it lets through shows while it moves.
keywords: ["cutoff", "confidence", "alert", "histogram"]
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { ThresholdSlider } from "carbon-components-svelte/viz";

  const amounts = [
    { x0: 1, x1: 10, count: 4 },
    { x0: 10, x1: 100, count: 60 },
    { x0: 100, x1: 1000, count: 420 },
    { x0: 1000, x1: 5000, count: 610 },
    { x0: 5000, x1: 10000, count: 90 },
    { x0: 10000, x1: 100000, count: 30 },
    { x0: 100000, x1: 1000000, count: 6 },
  ];
  /** @type {Intl.NumberFormatOptions} */
  const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 };
</script>

## Basic

Import `ThresholdSlider` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `bins` to how many cases there are from edge to edge. The limit stands on an edge, so no bar is cut in two and the numbers beside the slider are exact. Full bars are what it lets through.

<ThresholdSlider labelText="Checked by a second person from" bins={amounts} value={5000} format={euro} />

Bins can cover more or less than others. Each is drawn as wide as the next, and the arrow keys go from edge to edge. To count values into bins of the same width, use `bin` as for a [Histogram](/components/Histogram). For a number without cases, use a [Slider](/components/Slider).

## Try another limit

Set `from` to the limit in use. It stays as a thin line while another one is tried. Set `marks` to single cases that matter, such as mistakes. They are full when the limit lets them through.

Write what the limit lets through in text beside the slider. The bars and the marks are hidden from screen readers.

<FileSource src="/framed/ThresholdSlider/ThresholdSliderTry" />

`format` also writes the ticks and what screen readers read. It can say "Never" at the end.

## Full below

Set `side` to `"below"` when the limit lets through what is under it.

<ThresholdSlider labelText="Sent at once up to" side="below" bins={amounts} value={5000} format={euro} ticks={[1, 1000, 1000000]} />

## Logarithmic height

Set `scale` to `"log"` when most cases are on one side and the others are too low to see.

<ThresholdSlider labelText="Sent at once up to" scale="log" side="below" bins={amounts} value={5000} format={euro} />

To compare the bars of several sliders, set the same `maxCount` on them.

## Sizes

The bars are 48 pixels high by default. Set `size` to `"sm"` for 24 pixels or `"lg"` for 96.

<Stack gap={6}>
  <ThresholdSlider size="sm" labelText="Small" bins={amounts} value={5000} format={euro} />
  <ThresholdSlider size="lg" labelText="Large" bins={amounts} value={5000} format={euro} />
</Stack>

## Read-only

Set `readonly` for a limit that nobody may move. It has no handle and keeps its colors.

<ThresholdSlider readonly labelText="Set by the bank" bins={amounts} value={5000} format={euro} />

## Disabled

<ThresholdSlider disabled labelText="Checked from" bins={amounts} value={5000} format={euro} />
