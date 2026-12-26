---
components: ["TargetIndicator"]
description: Target indicator shows a value against a target or a limit, with a tick for where the value should be by now.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { TargetIndicator } from "carbon-components-svelte/viz";
</script>

## Basic

Import `TargetIndicator` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for a goal with a deadline or a budget: the fill is the value, the end of the track is the target, and a tick marks where the value should be by now. [VarianceIndicator](/components/VarianceIndicator) shows a signed difference from plan instead.

Pass `value`, `target`, and `expected`, the pace for today. Set `label` to name the graphic for screen readers; the attainment and the pace are added to it. Set `showValue` to write the attainment next to the track.

<TargetIndicator value={84} target={100} expected={78} label="Quota attainment" showValue />

## Pace

The bar changes color behind pace and once the target is met. The tick and the mark say the same by position. Past the target, the track extends and the mark shows where the target was.

<Stack gap={5}>
  <TargetIndicator value={52} target={100} expected={78} label="Behind" showValue />
  <TargetIndicator value={78} target={100} expected={78} label="On pace" showValue />
  <TargetIndicator value={91} target={100} expected={78} label="Ahead" showValue />
  <TargetIndicator value={118} target={100} expected={90} label="Met" showValue />
</Stack>

## Limits

Set `positive` to `"down"` when the target is a limit, such as a budget. Past it, the bar takes the error color and the accessible name says "over the limit". Below it, nothing is announced, since reaching a limit is no success.

Set `max` to the end of the track, and give every indicator in a set the same one, so their bars and limits compare. With `showValue`, a longer text makes its track shorter: give the whole set the same `numberWidth`, or put the numbers in a column of their own.

<Stack gap={5}>
  <TargetIndicator value={0.62} target={1} max={1.4} positive="down" format={{ style: "percent" }} label="Storage budget" />
  <TargetIndicator value={1.27} target={1} max={1.4} positive="down" format={{ style: "percent" }} label="Compute budget" />
</Stack>

## Format and sizes

`format` writes the values; `min` sets the start of the track when it is not zero.

<Stack gap={5}>
  <TargetIndicator value={1840000} target={2500000} expected={2100000} format={{ notation: "compact", style: "currency", currency: "USD" }} label="Bookings" showValue />
  <TargetIndicator value={64} target={100} expected={70} size="sm" label="Small" />
  <TargetIndicator value={64} target={100} expected={70} size="lg" label="Large" />
</Stack>

## Accessibility

With a `label`, a screen reader announces an image named with the label, the value against the target, the attainment as a percentage, and the pace in words. Without one, it reads the text that `showValue` writes. With neither, the graphic is decorative and hidden from assistive technology.

Set `translations` to change the words: `of`, `ahead`, `behind`, `onPace`, `met`, and `over`.

<TargetIndicator value={127} target={100} positive="down" label="Budget" translations={{ of: "von", over: "über dem Budget" }} locale="de" showValue />
