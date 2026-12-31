---
components: ["ActivityLanes"]
description: Activity lanes show what several people and agents did at the same time, one lane each on one time axis, with a line from a cause to its effect.
---

<script>
  import { ActivityLanes } from "carbon-components-svelte/viz";
  import AiAgent from "carbon-icons-svelte/lib/AiAgent.svelte";
  import Pen from "carbon-icons-svelte/lib/Pen.svelte";
  import View from "carbon-icons-svelte/lib/View.svelte";

  const at = (time) => Date.parse(`2026-12-27T${time}Z`);

  const now = at("18:46:20");

  /** @type {import("carbon-components-svelte/viz").ActivityLane[]} */
  const lanes = [
    { id: "ines", name: "Ines Albrecht", color: "purple" },
    { id: "farid", name: "Farid Rahimi", color: "teal" },
    { id: "agent", name: "Agent", icon: AiAgent },
  ];

  /** @type {import("carbon-components-svelte/viz").ActivityEvent[]} */
  const events = [
    { id: "places", lane: "agent", start: at("18:42:05"), text: "5 places", state: "proposed" },
    { id: "piotr", lane: "ines", start: at("18:43:04"), text: "Mon 06:00 Piotr", label: "Mon 06:00 to Piotr" },
    { id: "nils", lane: "farid", start: at("18:44:08"), text: "Thu 22:00 Nils", label: "Thu 22:00 to Nils" },
    { id: "emil", lane: "agent", start: at("18:44:14"), text: "Thu 06:00 Emil", state: "removed", because: "nils" },
    { id: "wednesday", lane: "farid", start: at("18:45:24"), text: "Wed 14:00", state: "open" },
    { id: "tuesday", lane: "ines", start: at("18:45:34"), text: "Tue 06:00", state: "open" },
  ];

  /** @type {import("carbon-components-svelte/viz").ActivityEvent[]} */
  const conflict = [
    ...events.slice(0, 4),
    { id: "wed-nils", lane: "farid", start: at("18:45:30"), text: "Wed 14:00 Nils", marked: true },
    { id: "wed-piotr", lane: "ines", start: at("18:45:34"), text: "Wed 14:00 Piotr", marked: true },
  ];

  /** @type {import("carbon-components-svelte/viz").ActivityLane[]} */
  const builds = [
    { id: "web", name: "Web shop", color: "blue" },
    { id: "payments", name: "Payments", color: "magenta" },
  ];

  /** @type {import("carbon-components-svelte/viz").ActivityEvent[]} */
  const runs = [
    { id: "w1", lane: "web", start: at("09:02:00"), end: at("09:14:00"), text: "Build 418" },
    { id: "p1", lane: "payments", start: at("09:05:00"), end: at("09:31:00"), text: "Build 97" },
    { id: "w2", lane: "web", start: at("09:10:00"), end: at("09:25:00"), text: "Build 419" },
    { id: "w3", lane: "web", start: at("09:33:00"), end: at("09:44:00"), text: "Build 420", because: "p1" },
  ];

  const on = (time) => Date.parse(`2026-12-28T${time}:00Z`);

  /** @type {import("carbon-components-svelte/viz").ActivityLane[]} */
  const studio = [
    { id: "lena", name: "Lena Vogt", color: "magenta" },
    { id: "omar", name: "Omar Nasser", color: "teal" },
    { id: "hana", name: "Hana Mori", color: "blue" },
  ];

  /** @type {import("carbon-components-svelte/viz").ActivityEvent[]} */
  const drawings = [
    { id: "eye", lane: "lena", start: on("14:12"), text: "Eye drawn" },
    { id: "inks", lane: "omar", start: on("14:26"), text: "Three inks" },
    { id: "margins", lane: "hana", start: on("14:58"), text: "Margins" },
    { id: "bee", lane: "lena", start: on("15:10"), text: "Bee drawn" },
    { id: "thin", lane: "omar", start: on("15:26"), text: "Thinner eye", because: "eye" },
    { id: "bleed", lane: "hana", start: on("15:31"), text: "Bleed 3 mm" },
  ];

  const icons = { eye: View, thin: View, bee: Pen };

  /** @type {import("carbon-components-svelte/viz").ActivityMarker[]} */
  const markers = [
    { x: on("14:15"), label: "Icon library" },
    { x: on("15:20"), label: "Lobby, Armonk" },
    { x: on("15:45"), label: "Print deadline", kind: "error" },
  ];

  let selected = "piotr";
</script>

## Basic

Import `ActivityLanes` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `lanes` to the people and agents, and `events` to what they did. Give a person the color of their [UserAvatar](/components/UserAvatar). A lane with an `icon` and no color shows the icon alone.

An event is `"done"` by default. Set `state` to `"proposed"`, `"removed"` or `"open"`, which lasts until `now`. Set `because` to the `id` of the event that caused it.

<ActivityLanes label="Changes to the plan" {lanes} {events} {now} utc />

Lanes are for a few minutes or hours in which several take part. For one person, long texts or many days, use [Timeline](/components/Timeline).

The arrow keys go from event to event: left and right in a lane, up and down to the nearest event of another. Screen readers read each event as a sentence, with the lane, the state and the cause. Set `label` on an event where its `text` is too short for that.

## Pick a moment

Press an event to pick it. The axis shows its time, and what came after it turns into an outline. Bind to `selected` to show how things were at that moment, and press the event again to let go.

<ActivityLanes
  label="Changes to the plan"
  {lanes}
  {events}
  {now}
  utc
  bind:selected
/>

## Play the events

Set `playable` for a button that selects the events one after another, in the order of their `start`. It goes on after the selected event. `playInterval` is the time for each one. A click or a key in the chart stops it, and a click on an event keeps that event selected.

`select` doesn't fire while it plays, so bind to `selected` to follow along. Bind to `playing` to start and stop from a button of your own.

<ActivityLanes
  label="Work on the poster"
  lanes={studio}
  events={drawings}
  utc
  playable
/>

With reduced motion, the line jumps from event to event instead of gliding.

## Pictures

Use the slot `event` for a picture of what changed, up to 20px high. It takes the place of the `text`, so give the events without a picture their text there. The slot has the `event` and its `lane`.

<ActivityLanes
  label="Work on the poster"
  lanes={studio}
  events={drawings}
  utc
>
  <svelte:fragment slot="event" let:event>
    {#if icons[event.id]}
      <svelte:component this={icons[event.id]} />
    {:else}
      {event.text}
    {/if}
  </svelte:fragment>
</ActivityLanes>

The slot is inside a button, so it takes only pictures and text. `text` stays required: screen readers read it, or the `label`, in place of the picture.

## Events that belong together

Set `marked` for a ring in the color of the lane, for example around two answers that were given at the same time.

<ActivityLanes
  label="Two answers for Wednesday"
  {lanes}
  events={conflict}
  {now}
  utc
/>

## Moments across all lanes

Set `markers` for moments that aren't events, such as a release or a file sent to the printer. Each has an `x`, which is a time like an event's `start`, a `label`, and a `kind` for a color.

A marker outside the time range isn't drawn, and it never makes the range longer. Set `domain` to make room for one, such as a deadline.

<ActivityLanes
  label="Work on the poster"
  lanes={studio}
  events={drawings}
  {markers}
  domain={[on("14:00"), on("15:50")]}
  utc
/>

Screen readers read the markers as a list before the lanes, each with its time, such as "15:20, Lobby, Armonk". One without a `label` is only drawn.

## With an end

Set `end` where an event has a length. Bars of one lane that would touch go below each other, and the lane grows.

<ActivityLanes label="Builds this morning" lanes={builds} events={runs} utc />
