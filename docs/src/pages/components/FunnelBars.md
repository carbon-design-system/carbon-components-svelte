---
components: ["FunnelBars"]
description: Funnel bars show how a count narrows across ordered stages, such as a signup or checkout flow, with the conversion rate and the drop at each step.
---

<script>
  import { Button, Stack } from "carbon-components-svelte";
  import { DeltaIndicator, FunnelBars } from "carbon-components-svelte/viz";

  const stages = [
    { id: "visit", label: "Visitors", value: 10000 },
    { id: "signup", label: "Signup", value: 6000 },
    { id: "activate", label: "Activated", value: 3000 },
    { id: "paid", label: "Paid", value: 900 },
  ];

  const baseline = { visit: 1, signup: 0.55, activate: 0.52, paid: 0.33 };

  const DAY = 86_400_000;
  const pipeline = [
    { id: "lead", label: "Lead", value: 1200 },
    { id: "demo", label: "Demo", value: 640, medianDurationMs: 4 * DAY },
    { id: "proposal", label: "Proposal", value: 310, medianDurationMs: 7 * DAY },
    { id: "won", label: "Won", value: 96, medianDurationMs: 12 * DAY },
  ];

  let selected = "activate";
  let live = stages;

  function reshuffle() {
    let previous = 8000 + Math.round(Math.random() * 4000);
    live = stages.map((stage, i) => {
      if (i > 0) previous = Math.round(previous * (0.3 + Math.random() * 0.5));
      return { ...stage, value: previous };
    });
  }
</script>

## Basic

Import `FunnelBars` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Pass `stages` in order and set `label` to name the funnel. Bar length is relative to the largest stage.

<FunnelBars {stages} label="Signup funnel, last 30 days" />

## Rates

Set `rate` to choose which conversion rate to show. `"overall"` is relative to the first stage and `"step"` to the previous one.

### Step

<FunnelBars {stages} label="Signup funnel" rate="step" />

### Both

<FunnelBars {stages} label="Signup funnel" rate="both" />

### None

<FunnelBars {stages} label="Signup funnel" rate="none" />

## Drop-off

### Show what each stage lost

Set `showDrop` to draw the lost part as a hatched bar, with the change from the previous stage as a percentage.

<FunnelBars {stages} label="Signup funnel" rate="step" showDrop />

### Highlight the largest drop

Set `highlight` to `"largest-drop"` to flag the stage that lost the most, or to a stage `id` to flag a specific one. The flag uses an icon as well as color.

<FunnelBars {stages} label="Signup funnel" rate="step" showDrop highlight="largest-drop" />

## Velocity

Give each stage a `medianDurationMs`, the median time it took to reach from the previous one, and set `showDuration` to write it as a column. The first stage has no previous one, so its cell is blank.

<FunnelBars stages={pipeline} label="Sales pipeline velocity" rate="step" showDuration />

## Shape

### Centered

Set `align` to `"center"` for the classic funnel silhouette. The bar lengths are unchanged.

<FunnelBars {stages} label="Signup funnel" align="center" showDrop />

### Square root scale

A very small last stage can vanish on a linear scale. Set `scale` to `"sqrt"` to keep it visible. Because bar lengths are then no longer proportional, a "Not to scale" note is always shown.

<FunnelBars {stages} label="Signup funnel" scale="sqrt" />

## Sizes

Set `size` to control the row height.

<Stack gap={7}>
  <FunnelBars {stages} label="Small funnel" size="sm" />
  <FunnelBars {stages} label="Medium funnel (default)" />
  <FunnelBars {stages} label="Large funnel" size="lg" />
</Stack>

## Color

### Semantic or categorical

Set `color` to a semantic name, a categorical index from 1 to 14, a viz token name, or any CSS color.

<Stack gap={7}>
  <FunnelBars {stages} label="Neutral funnel" color="neutral" />
  <FunnelBars {stages} label="Categorical funnel" color={3} />
</Stack>

### Per stage

Give a stage its own `color` to override the funnel's.

<FunnelBars
  label="Signup funnel"
  stages={[
    { id: "visit", label: "Visitors", value: 10000 },
    { id: "signup", label: "Signup", value: 6000 },
    { id: "activate", label: "Activated", value: 3000 },
    { id: "paid", label: "Paid", value: 900, color: "success" },
  ]}
/>

## Formatting

Set `format` to `Intl.NumberFormat` options or a function. Values use compact notation by default.

<FunnelBars {stages} label="Signup funnel" format={{ maximumFractionDigits: 0 }} />

## Selectable

Set `selectable` to make stages interactive and bind `selected`. Use the arrow keys to move between stages and Enter or Space to select one. The `select` event fires on user action only.

<FunnelBars
  {stages}
  label="Signup funnel"
  rate="step"
  selectable
  bind:selected
  on:select={(e) => console.log("select", e.detail.stage.id)}
/>

## Loading, error, and no data

Set `loading` while the data is on its way, and `error` when it could not load. Without `stages`, the funnel says so. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={7}>
  <FunnelBars loading label="Signup funnel" />
  <FunnelBars error label="Signup funnel" />
  <FunnelBars stages={[]} emptyText="No signups yet" label="Signup funnel" />
</Stack>

## Slots

Use the `label`, `value`, and `rate` slots to customize a cell. Each receives `stage`, `stats`, and `index`.

<FunnelBars {stages} label="Signup funnel" rate="step">
  <svelte:fragment slot="rate" let:stage let:stats>
    {#if stats.stepRate !== null}
      <DeltaIndicator value={stats.stepRate - baseline[stage.id]} format="percent" size="sm" label="vs target" />
    {/if}
  </svelte:fragment>
</FunnelBars>

## Live data

Reassign `stages` to update. Rows are keyed by `id`, so bars animate to their new length instead of being recreated.

<Button size="small" kind="tertiary" on:click={reshuffle}>Randomize</Button>

<FunnelBars stages={live} label="Live funnel" rate="step" showDrop highlight="largest-drop" />

## Links

Give a stage an `href` to render its label as a link.

<FunnelBars
  label="Signup funnel"
  stages={[
    { id: "visit", label: "Visitors", value: 10000, href: "#visitors" },
    { id: "signup", label: "Signup", value: 6000, href: "#signup" },
  ]}
/>

## Accessibility

The funnel is a table. Its caption is the `label` and the overall conversion, and each stage is a row with a row header. The bars are hidden from screen readers, because the value and rate columns say what they show. The column headers are read and not shown. Set `translations` to translate them, together with the words of the caption and of the highlight icon. A name is cut after 192 pixels, and its `title` has all of it.
