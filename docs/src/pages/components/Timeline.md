---
components: ["Timeline", "TimelineItem"]
description: Timelines list dated events down a rail, such as the steps of an order, a deploy history, an audit trail or a changelog. Each event has a status marker, a time and a description.
keywords: ["history", "activity", "audit", "changelog", "tracking"]
---

<script>
  import { Timeline } from "carbon-components-svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";

  const now = Date.UTC(2026, 10, 6, 15, 0);
  const at = (days, hour, minute = 0) =>
    Date.UTC(2026, 10, 6 - days, hour, minute);

  const events = [
    { id: "created", time: at(2, 9, 12), titleText: "Account created" },
    { id: "verified", time: at(2, 9, 40), titleText: "Email verified" },
    { id: "plan", time: at(1, 15, 5), titleText: "Moved to the Team plan" },
  ];

  const statuses = [
    { id: "success", time: at(0, 9), titleText: "Backup completed", status: "success" },
    { id: "warning", time: at(0, 10), titleText: "Disk 85% full", status: "warning" },
    { id: "error", time: at(0, 11), titleText: "Replica failed", status: "error" },
    { id: "info", time: at(0, 12), titleText: "Maintenance window announced", status: "info" },
    { id: "pending", time: at(0, 13), titleText: "Failing over", status: "pending" },
    { id: "custom", time: at(0, 14), titleText: "Note from Grace Lee", icon: Edit },
  ];

  const audit = [
    { id: "a1", time: at(0, 14, 20), titleText: "Ada Okafor changed the billing email" },
    { id: "a2", time: at(0, 9, 5), titleText: "Grace Lee invited 3 members" },
    { id: "a3", time: at(1, 16, 40), titleText: "Ada Okafor enabled single sign-on" },
    { id: "a4", time: at(5, 11, 15), titleText: "Grace Lee created the workspace" },
  ];

  const order = [
    { id: "ordered", time: at(2, 9, 12), titleText: "Ordered", status: "success" },
    { id: "packed", time: at(1, 16, 40), titleText: "Packed", descriptionText: "Packed at the Reno warehouse.", status: "success" },
    { id: "shipped", time: at(1, 21, 5), titleText: "Shipped", descriptionText: "Handed to the carrier.", status: "success" },
    { id: "out", time: at(0, 14, 30), titleText: "Out for delivery", descriptionText: "The driver is 4 stops away.", status: "pending" },
    { id: "delivered", titleText: "Delivered", descriptionText: "Expected today by 8 PM." },
  ];
</script>

## Basic

Pass `items`, each with an `id` and a `titleText`. Set `time` to show when an event happened. A time under a week old also says how long ago it was, and the older ones show the time alone. Name the list with `aria-label`, such as "Order 1042": the timeline is an ordered list, and the name is what a screen reader reads for it. Each time is in a `time` element.

<Timeline aria-label="Account history" items={events} {now} timeZone="UTC" />

## Markers

### Statuses

Set `status` on an event to pick its marker. Each status has its own shape, so the markers read without color, and its name is read to screen readers before the title. Set `status` only where it means something: a marker on every event hides the ones that matter. An event with no status gets a plain dot.

| Status | Marker | Name read aloud |
| --- | --- | --- |
| `success` | Check in a circle | Success |
| `warning` | Exclamation in a triangle | Warning |
| `error` | Slashed circle | Error |
| `info` | Exclamation in a square | Information |
| `pending` | Half-filled circle | In progress |

<Timeline aria-label="Database events" items={statuses.slice(0, 5)} {now} timeZone="UTC" />

### Custom icon

Set `icon` on an event to a Carbon icon, such as for a comment from a person. A `status` on the same event still adds its name for screen readers.

<Timeline aria-label="Notes" items={statuses.slice(4)} {now} timeZone="UTC" />

Use `statusDescription` to translate the names, or to say something other than the status:

```svelte
<Timeline
  items={events}
  statusDescription={(status) => (status === "error" ? "Failed" : "")}
/>
```

## Order

Events sort by `time`, so the array can arrive in any order. Set `order` to `"desc"` for the newest first, as in an audit trail. Events with the same time keep their order in `items`.

<Timeline aria-label="Audit trail" items={audit} order="desc" {now} timeZone="UTC" />

An event with no `time` counts as the latest: it ends the list under `"asc"` and starts it under `"desc"`.

## Times

Each time is written as an absolute time with how long ago it was, which updates as the page stays open. All the times share one timer for each cadence, so a long history does not add timers.

### Relative time

Set `relativeWithin` to the age in milliseconds after which an event shows its time alone. It defaults to a week. Set it to `0` to never show how long ago, or to `Infinity` to always show it.

<Timeline aria-label="Account history, absolute times" items={events} relativeWithin={0} {now} timeZone="UTC" />

### Time format

Set `timeFormat` to `Intl.DateTimeFormat` options. Under day headings the time is the time of day alone, and otherwise the date and time. Set `locale` and `timeZone` to write times for a reader other than the browser's.

<Timeline aria-label="Account history in German" items={events} locale="de" timeZone="Europe/Berlin" timeFormat={{ dateStyle: "full", timeStyle: "short" }} relativeWithin={0} {now} />

## Group by day

Set `groupBy` to `"day"` to put each day under a heading, such as "Today", "Yesterday" or "Nov 5". The headings are in a list of days, each holding its own list of events, and the rail breaks at each heading. A day begins at midnight in `timeZone`.

<Timeline aria-label="Audit trail by day" items={audit} order="desc" groupBy="day" {now} timeZone="UTC" />

The headings fit the page's outline: inside a [Section](/components/Heading) they sit one level below it, and the default outside one is `h3`. Set `headingLevel` to override it. Set `groupText` to write the headings yourself.

The headings stay at the top of the scrolling ancestor until their day has passed. Set `stickyHeaders` to `false` to let them scroll away, or set `--ccs-timeline-sticky-offset` to clear a fixed header:

```svelte
<div style="--ccs-timeline-sticky-offset: 3rem">
  <Timeline items={events} groupBy="day" />
</div>
```

## Sizes

Set `size` to control the space between events. The default is `"md"`. Set it to `"sm"` for a timeline in a tight space, such as a side panel.

<Timeline aria-label="Account history, small" items={events} size="sm" {now} timeZone="UTC" />

### Extra small

Set `size` to `"xs"` to compare the times of many events, such as the ones of a security case or a night shift. The times stand in a column before the rail, and the title and description share a line. The description goes below the title when there is no room for it. Each event shows its time alone, without how long ago it was.

<FileSource src="/framed/Timeline/CaseTimeline" />

With `groupBy="none"`, each time has a date too. The time then goes above the title when the timeline is narrower than 42rem. Set `timeFormat={{ timeStyle: "short" }}` for events of one day.

## Layout

### Alternate

Set `layout` to `"alternate"` to put the events on both sides of a rail down the middle, with the time opposite each. It needs room: below a timeline width of 40rem, it falls back to one side, and it reads the timeline's own width, not the window's. It has no effect with `size="xs"`.

<Timeline aria-label="Order, alternating" items={order} layout="alternate" {now} timeZone="UTC" />

## Long histories

Set `limit` to the most events to show. The earlier ones collapse behind a button at the early end of the list, and a collapsed event is not rendered, so a history of hundreds mounts only what it shows. Set `showMoreText` and `showLessText` to write the button, with the number of collapsed events. Set `limit` for any history over a few dozen events: the collapsed events cost nothing to render. The [Changelog](#changelog) pattern shows it.

```svelte
<Timeline items={events} limit={20} bind:expanded />
```

## Content

The `content` slot receives each `item` and its `index` in `items`, and renders under the description.

```svelte
<Timeline items={deploys}>
  <svelte:fragment slot="content" let:item>
    {#if item.logUrl}
      <Link href={item.logUrl}>View log</Link>
    {/if}
  </svelte:fragment>
</Timeline>
```

### Composing

`TimelineItem` is the row `Timeline` draws. Put it in the default slot for an event that needs markup in its title or description. These rows come after the ones `items` draws, and `order`, `groupBy` and `limit` leave them alone, so use them with `groupBy="none"`.

<FileSource src="/framed/Timeline/ComposedTimeline" />

## Live updates

A static history is silent: the timeline is not a live region. Set `live` for a timeline that gets events while the page is open: a new event is announced politely, as "New event: Smoke test failed", or "3 new events" for several. Set `liveDescription` to write it. It is spoken through the shared announcer, so it also reaches a timeline in an open modal. The first render is never announced, nor are events earlier than the latest one there was, so a button that loads more of the past stays silent. Use `live` only for events that arrive while the page is open; a static history announced event by event is noise.

<FileSource src="/framed/Timeline/LiveTimeline" />

## Patterns

### Order tracking

Events run oldest first. The step in progress has `status="pending"`, which also gives it `aria-current="step"`, and a step with no `time` yet stays at the end.

<FileSource src="/framed/Timeline/OrderTracking" />

### Deploy history

Events run newest first under a heading for each day. A failure has the `"error"` status, and the `content` slot adds a button to the events that need one.

<FileSource src="/framed/Timeline/DeployHistory" />

### Changelog

A long history shows its latest events and collapses the rest behind a button. Bind `expanded` to read or set it.

<FileSource src="/framed/Timeline/Changelog" />

## Right-to-left

In a right-to-left page the rail and the markers sit at the right, and the text runs right to left beside them. Under `layout="alternate"` the sides swap with the page. Each time keeps the direction of its `locale`, so a left-to-right date reads correctly in a right-to-left page.

## Forced colors

Under forced colors, such as a Windows contrast theme, the rail and the markers are drawn in the system text color, and a status marker is an [IconIndicator](/components/IconIndicator), which draws its own. The shapes tell the statuses apart.

## Server rendering

The server's text never depends on the server's clock, locale or time zone. With none of `now`, `locale` and `timeZone` set, the server and the first render in the browser print dates in `"en"` and UTC: headings are dates such as "Nov 6, 2026", and no time is relative. Once the page is in the browser, the headings become "Today" and "Yesterday", the times move to the browser's zone, and the relative times appear and update.

Set `locale` and `timeZone` to print the same times throughout, for a reader other than the browser's. Set `now` to a fixed instant for a page that is rendered once, such as a static report: it gives the server "Today" and the relative times too, and stops them from updating.

## Usage

| Do | Why |
| --- | --- |
| Use a timeline for a read-only history of events with a time and a status: an order, a deploy, an audit trail, a changelog. | The rail, the markers and the times show order and outcome at a glance. |
| Use [ProgressIndicator](/components/ProgressIndicator) when the user moves through steps, and each step is a place to go to. | A timeline's events are records, not navigation. |
| Use [StructuredList](/components/StructuredList) for rows of the same fields to compare, with no order in time. | A list lines up the fields; a timeline lines up the times. |
| Use [DescriptionList](/components/DescriptionList) for a set of labeled values for one thing. | It pairs each label with its value. |
| Give every event a short `titleText` and keep the detail in `descriptionText`. | The title is what a reader scans down the rail. |
