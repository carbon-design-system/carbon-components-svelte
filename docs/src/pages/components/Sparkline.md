---
components: ["Sparkline"]
description: Sparkline is a small line or bar chart without axes, sized for a tile or a table cell next to the number it explains.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { Sparkline } from "carbon-components-svelte/viz";
</script>

## Basic

Import `Sparkline` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Create a sparkline with `values`, an array of numbers to plot. Set `label` to an accessible description of the series, such as "Requests per minute, last 24 hours", whenever the chart conveys information not stated elsewhere. Leave `label` empty to mark the chart as decorative.

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} label="Requests per minute, last 24 hours" />

## Kinds

Set `kind` to `"line"` or `"bar"` to choose how the series is drawn.

### Line

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} kind="line" />

### Bar

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} kind="bar" />

## Colors

### Semantic

Set `color` to `"interactive"`, `"neutral"`, `"muted"`, `"success"`, `"error"`, `"warning"`, or `"info"` to match the series to its meaning. `"muted"` is a lighter gray than `"neutral"`, for a series that shouldn't draw the eye, such as all other values.

<Stack gap={5}>
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="interactive" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="neutral" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="muted" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="success" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="error" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="warning" />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="info" />
</Stack>

### Categorical

Set `color` to a number from 1 to 14 to use Carbon's categorical data visualization palette, or to a token name such as `"seq-blue-07"`. The colors adapt to light and dark themes.

<Stack gap={5}>
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color={1} />
  <Sparkline values={[9, 6, 11, 5, 8, 4, 7, 10, 6, 3, 8, 5]} color={2} />
  <Sparkline values={[2, 3, 5, 4, 6, 8, 7, 9, 11, 10, 12, 14]} color={3} />
</Stack>

### Custom

Any other string is used as a CSS color.

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} color="rebeccapurple" />

## Missing values

A `null` or non-finite value is a gap. It keeps its slot, so the rest of the series stays aligned and two sparklines with different missing samples still line up.

<Stack gap={5}>
  <Sparkline values={[4, 7, 3, null, null, 12, 8, 6, 10, 14, 9, 13]} />
  <Sparkline values={[4, 7, 3, null, null, 12, 8, 6, 10, 14, 9, 13]} fill />
  <Sparkline values={[4, 7, 3, null, null, 12, 8, 6, 10, 14, 9, 13]} kind="bar" />
</Stack>

## Filled area

Set `fill` to `true` to shade the area under a line sparkline.

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} kind="line" fill />

## End point

Set `endPoint` to `true` to mark the last value with a dot, when a number next to the line says what that value is.

<Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} endPoint />

## Forecast

Set `forecastFrom` to the index of the first projected value. The line is dashed from there, and the two parts meet.

<Sparkline values={[12, 14, 13, 17, 16, 19, 21, 22, 24]} forecastFrom={5} width={160} height={32} label="Projected signups" />

## Fixed range

By default, the lowest value sits at the bottom and the highest at the top, so a small change can look large. Set `min` and `max` to choose the range, and give two sparklines the same one so their heights compare.

<Stack gap={5}>
  <Sparkline values={[2, 3, 4, 3, 5]} min={0} max={14} />
  <Sparkline values={[9, 11, 8, 12, 13]} min={0} max={14} />
</Stack>

## Sizing

Set `width` and `height` in pixels. A CSS width or height stretches the chart instead, and the line and the dot keep their thickness.

<Stack gap={5}>
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} width={160} height={40} />
  <Sparkline values={[4, 7, 3, 9, 5, 12, 8, 6, 10, 14, 9, 13]} endPoint style="inline-size: 100%" />
</Stack>

## Right-to-left

Time runs from left to right in every language, so a sparkline doesn't mirror.
