---
components: ["SegmentedProgress"]
description: Segmented progress shows how many of a fixed number of steps are done, one segment per step.
---

<script>
  import { Stack } from "carbon-components-svelte";
  import { SegmentedProgress } from "carbon-components-svelte/viz";
</script>

## Basic

Import `SegmentedProgress` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it when progress is a count of steps rather than a share: an onboarding checklist, a rollout in waves, a form with pages. For a continuous bar, use [ProgressBar](/components/ProgressBar).

Pass `value` for the steps done and `max` for the steps in all. Set `label` to name the graphic for screen readers. Set `showValue` to write it next to the segments.

<SegmentedProgress value={4} max={8} label="Onboarding" showValue />

## Partial steps

A fraction fills part of a segment, for a step that is under way.

<SegmentedProgress value={2.5} max={4} label="Rollout" showValue />

## Status and sizes

Set `status` to color the done segments by state.

<Stack gap={5}>
  <SegmentedProgress value={5} max={5} status="success" label="Done" showValue />
  <SegmentedProgress value={3} max={5} status="warning" label="Slow" showValue />
  <SegmentedProgress value={1} max={5} status="error" label="Blocked" showValue />
  <SegmentedProgress value={3} max={5} size="sm" label="Small" />
  <SegmentedProgress value={3} max={5} size="lg" label="Large" />
</Stack>

## Accessibility

With a `label`, the graphic is a progress bar with that name and the count as its value, such as "4 of 8". Without one, it reads the count that `showValue` writes. With neither, it is decorative and hidden from assistive technology. Set `translations` to translate the word "of".
