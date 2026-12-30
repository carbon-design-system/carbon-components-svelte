---
components: ["FlameGraph"]
description: Flame graph shows where the time of a program goes, with each call as wide as its time and above its caller.
keywords: ["profile", "profiler", "call stack", "performance"]
---

<script>
  import { FlameGraph } from "carbon-components-svelte/viz";

  const profile = [
    { id: "main", parent: null, name: "loadReport", ms: 812 },
    { id: "render", parent: "main", name: "render", ms: 430 },
    { id: "layout", parent: "render", name: "layout", ms: 260 },
    { id: "measure", parent: "layout", name: "measureText", ms: 190 },
    { id: "paint", parent: "render", name: "paint", ms: 120 },
    { id: "fetch", parent: "main", name: "fetch", ms: 210 },
    { id: "json", parent: "fetch", name: "JSON.parse", ms: 150 },
    { id: "parse", parent: "main", name: "parse", ms: 96 },
    { id: "tokenize", parent: "parse", name: "tokenize", ms: 70 },
    { id: "gc", parent: "main", name: "collectGarbage", ms: 40 },
  ];
  const ms = (value) => `${value} ms`;

  let root = "render";
</script>

## Basic

Import `FlameGraph` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

It shows how much time each call took, not when. When the order matters, use a [SpanWaterfall](/components/SpanWaterfall).

It is an [IcicleChart](/components/IcicleChart) that starts at the bottom, and takes the same props. Pass one row per call, with its time and all it calls in `value`. The empty room above a call is the time it spent itself. Set `direction` to `"down"` to start at the top.

<FlameGraph data={profile} id="id" parent="parent" value="ms" label="name" format={ms} title="Where the time goes" />

## Inside a call

Set `root` to the call to start from. Its callers stay below it at full width, as steps back out. Set it from `select` to go in and out with a press.

<FlameGraph
  data={profile}
  id="id"
  parent="parent"
  value="ms"
  label="name"
  format={ms}
  title="Where the time goes"
  selectable
  bind:root
  on:select={({ detail }) => {
    root = detail.id;
  }}
/>

## Shares

<FlameGraph data={profile} id="id" parent="parent" value="ms" label="name" valueType="percent" sort="value" toolbar title="Share of the time" />

## Accessibility

As in [IcicleChart](/components/IcicleChart), the chart is one tab stop and works as a slider, with one step per call, each before what it calls. The data table lists every call with its level, its time and its share.
