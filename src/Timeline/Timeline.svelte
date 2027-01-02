<script>
  /**
   * @typedef {import("../utils/timeline.js").TimelineStatus} TimelineStatus
   * @typedef {object} TimelineEvent
   * @property {string | number} id - Unique in the list. Keys the row.
   * @property {Date | number | string} [time] - When it happened. Leave it out for a step with no time yet.
   * @property {string} [titleText]
   * @property {string} [descriptionText]
   * @property {TimelineStatus} [status] - `"pending"` marks the step in progress.
   * @property {import("../utils/icon-component.js").IconComponent} [icon] - Replaces the status icon.
   * @typedef {object} TimelineGroupContext
   * @property {number} [now] - The reference instant, in milliseconds. Unset until the browser's clock is read.
   * @property {string} [locale]
   * @property {string} [timeZone]
   * @restProps {div}
   * @slot {{ item: TimelineEvent; index: number }} content - Under each event's description. `index` is the position in `items`.
   * @slot {{}} - `TimelineItem`s after the ones `items` draws. They keep their place: `order`, `groupBy` and `limit` do not touch them, so use them with `groupBy="none"`.
   */

  /**
   * Specify the events. They are sorted by `time` (see `order`), so the
   * array can arrive in any order. Each `id` must be unique.
   * @type {ReadonlyArray<TimelineEvent>}
   */
  export let items = [];

  /**
   * Specify the direction: `"asc"` puts the oldest first, as for the steps
   * of an order, and `"desc"` the newest first, as for a changelog or an
   * audit trail. Events with the same time, and events with no time, keep
   * their order in `items`; an event with no time counts as the latest, so
   * an in-progress step ends the list under `"asc"`.
   * @type {"asc" | "desc"}
   */
  export let order = "asc";

  /**
   * Set to `"day"` to put each day under a heading, such as "Today" or
   * "Nov 5". The headings are in a list of days, each holding its own list
   * of events.
   * @type {"none" | "day"}
   */
  export let groupBy = "none";

  /**
   * Specify the heading text of a day. It receives the day's first time and
   * the reference instant, locale and time zone in use.
   * @type {(time: number, context: TimelineGroupContext) => string}
   */
  export let groupText = defaultGroupText;

  /**
   * Specify the level of the day headings, so they fit the page's outline.
   * Unset, it is one level below the enclosing `Section`'s, or 3 outside one.
   * @type {2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /**
   * Set to `false` to let the day headings scroll away. They otherwise stay
   * at the top of the scrolling ancestor until their day has passed. Set
   * `--ccs-timeline-sticky-offset` to clear a fixed header.
   */
  export let stickyHeaders = true;

  /**
   * Specify the layout. `"alternate"` puts the events on both sides of a
   * rail down the middle, with the time opposite, when the timeline is wider
   * than 40rem, and on one side below that. It has no effect with
   * `size="xs"`.
   * @type {"start" | "alternate"}
   */
  export let layout = "start";

  /**
   * Specify the density. `"sm"` tightens the space between events. `"xs"`
   * puts the times in a column before the rail, so they can be compared, and
   * the title and description in one line. With `groupBy="none"`, the time
   * goes above the title when the timeline is narrower than 42rem.
   * @type {"md" | "sm" | "xs"}
   */
  export let size = "md";

  /**
   * Specify the most events to show. The earlier ones collapse behind a
   * button, so a long history mounts only what it shows. The default shows
   * them all.
   * @type {number}
   */
  export let limit = Infinity;

  /**
   * Set to `true` to show the events past `limit`.
   * @bindable writable
   */
  export let expanded = false;

  /**
   * Set an id for the container div element. The list derives its id
   * from it.
   */
  export let id = useId("timeline");

  /**
   * Specify how old an event can be, in milliseconds, and still show how
   * long ago it was beside its time. Older events show the time alone, which
   * also keeps their times from updating. `0` never shows it and `Infinity`
   * always does. It has no effect with `size="xs"`, which shows the time
   * alone.
   */
  export let relativeWithin = 604_800_000;

  /**
   * Specify how each time is written. Under day headings it is the time of
   * day alone, and otherwise the date and time.
   * @type {Intl.DateTimeFormatOptions | undefined}
   */
  export let timeFormat = undefined;

  /**
   * Fix the reference instant for "Today", the relative times and
   * `relativeWithin`. This stops the live update. Unset, the clock is read
   * once the page is in the browser, and until then the headings are dates
   * and no time is relative, so the server's text does not depend on its
   * clock.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Specify the locale of the times and headings. Unset, it is `"en"` on the
   * server and until the page mounts, then the browser's locale. Set it,
   * with `timeZone`, to print the same text throughout.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the IANA time zone of the times, and of where each day begins.
   * Unset, it is `"UTC"` on the server and until the page mounts, then the
   * browser's zone.
   * @type {string | undefined}
   */
  export let timeZone = undefined;

  /**
   * Set to `true` to announce events added after the first render, such as
   * a deploy that finishes while the page is open. A static history stays
   * silent, and so do events earlier than the latest one shown before, as
   * when a page loads more of the past.
   */
  export let live = false;

  /**
   * Specify the words for a status, which screen readers hear before the
   * title. Return `""` for none.
   * @type {(status: TimelineStatus | undefined) => string}
   */
  export let statusDescription = defaultStatusDescription;

  /**
   * Specify the announcement for events added while `live`.
   * @type {(added: ReadonlyArray<TimelineEvent>) => string}
   */
  export let liveDescription = defaultLiveDescription;

  /**
   * Specify the text of the button that shows the collapsed events.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let showMoreText = defaultShowMoreText;

  /**
   * Specify the text of the button that collapses them again.
   * @type {(count: number) => string}
   */
  export let showLessText = defaultShowLessText;

  import { getContext, onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { toTimestamp } from "../utils/relative-time.js";
  import {
    buildTimeline,
    defaultGroupText,
    defaultStatusDescription,
  } from "../utils/timeline.js";
  import TimelineItem from "./TimelineItem.svelte";

  const localeContext = getLocaleContext();

  /** @type {Intl.DateTimeFormatOptions} */
  const TIME_OF_DAY = { timeStyle: "short" };
  /** @type {Intl.DateTimeFormatOptions} */
  const DATE_AND_TIME = { dateStyle: "medium", timeStyle: "short" };

  /**
   * @param {number} count
   * @param {string} [locale]
   */
  function defaultShowMoreText(count, locale) {
    return `Show ${count.toLocaleString(locale)} earlier ${count === 1 ? "event" : "events"}`;
  }

  function defaultShowLessText() {
    return "Show fewer events";
  }

  /** @param {ReadonlyArray<TimelineEvent>} added */
  function defaultLiveDescription(added) {
    if (added.length === 1) {
      return added[0].titleText
        ? `New event: ${added[0].titleText}`
        : "New event";
    }
    return `${added.length} new events`;
  }

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  const itemSize = writable(size);
  $: itemSize.set(size);
  setContext("carbon:Timeline", { size: itemSize });

  /** @type {null | HTMLDivElement} */
  let root = null;
  // New events are spoken through the shared announcer, which also reaches a
  // timeline inside an open modal dialog.
  const liveChannel = createAnnouncerChannel(() => root);

  /** @type {Set<TimelineEvent["id"]> | undefined} */
  let seen;
  // The time of the latest event in `seen`.
  let latest = Number.NEGATIVE_INFINITY;
  let mounted = false;
  // The show more button names the list it expands.
  $: listId = `${id}-list`;
  /** @type {number | undefined} */
  let clock;

  /** @param {ReadonlyArray<TimelineEvent>} events */
  function remember(events) {
    seen = new Set(events.map((event) => event.id));
    latest = Number.NEGATIVE_INFINITY;
    for (const event of events) {
      const time = toTimestamp(event.time);
      if (time > latest) latest = time;
    }
  }

  /** @param {ReadonlyArray<TimelineEvent>} events */
  function announceAdded(events) {
    const known = seen;
    const since = latest;
    remember(events);
    if (!known) return;
    const added = events.filter((event) => {
      if (known.has(event.id)) return false;
      const time = toTimestamp(event.time);
      return Number.isNaN(time) || time >= since;
    });
    if (added.length > 0) liveChannel.announce(liveDescription(added));
  }

  function toggle() {
    expanded = !expanded;
  }

  // The server and the first client render know no clock, locale or zone of
  // the browser: they print "en" and UTC, with dates for headings and no
  // relative time. Once mounted, the browser's values take over.
  $: language = locale ?? $localeContext.locale ?? (mounted ? undefined : "en");
  // A zone in `timeFormat` goes before the one of the app.
  $: zone =
    timeZone ??
    (timeFormat?.timeZone ? undefined : $localeContext.timeZone) ??
    (mounted ? undefined : "UTC");
  $: referenceNow = now == null ? clock : toTimestamp(now);
  $: timeline = buildTimeline(items, {
    order,
    groupBy,
    limit,
    expanded,
    now: referenceNow,
    locale: language,
    timeZone: zone,
    groupText,
  });
  $: grouped = groupBy === "day";
  $: itemTimeFormat = timeFormat ?? (grouped ? TIME_OF_DAY : DATE_AND_TIME);
  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3)
  }`;
  // The button sits at the earlier end of the list, where the hidden events
  // are: above it for oldest first, below for newest first.
  $: collapsible = timeline.earlier > 0;
  $: toggleText = expanded
    ? showLessText(timeline.earlier)
    : showMoreText(timeline.earlier, locale ?? $localeContext.locale);
  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));
  $: if (mounted && live) announceAdded(items);

  onMount(() => {
    remember(items);
    clock = Date.now();
    mounted = true;
    return liveChannel.connect();
  });
</script>

<div
  bind:this={root}
  class:bx--timeline={true}
  class:bx--timeline--sm={size === "sm"}
  class:bx--timeline--xs={size === "xs"}
  class:bx--timeline--dated={size === "xs" && !grouped}
  class:bx--timeline--alternate={layout === "alternate" && size !== "xs"}
  class:bx--timeline--sticky={stickyHeaders}
  {id}
  {...rest}
>
  {#if collapsible && order === "asc"}
    <div class:bx--timeline__more={true}>
      <Button
        kind="ghost"
        size="sm"
        aria-expanded={expanded}
        aria-controls={listId}
        on:click={toggle}>{toggleText}</Button
      >
    </div>
  {/if}
  <ol
    id={listId}
    class:bx--timeline__list={true}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
  >
    {#each timeline.groups as group (group.key)}
      {#if grouped}
        <li
          class:bx--timeline__group={true}
          data-heading={size === "xs" ? group.label : undefined}
        >
          {#if group.label !== null}
            <svelte:element
              this={headingTag}
              class:bx--timeline__heading={true}
            >
              {group.label}
            </svelte:element>
          {/if}
          <ol class:bx--timeline__list={true}>
            {#each group.rows as row (row.key)}
              {@const event = row.item}
              <TimelineItem
                time={event.time}
                titleText={event.titleText}
                descriptionText={event.descriptionText}
                status={event.status}
                icon={event.icon}
                timeFormat={itemTimeFormat}
                {relativeWithin}
                {now}
                locale={language}
                timeZone={zone}
                {statusDescription}
              >
                <slot name="content" item={event} index={row.index} />
              </TimelineItem>
            {/each}
          </ol>
        </li>
      {:else}
        {#each group.rows as row (row.key)}
          {@const event = row.item}
          <TimelineItem
            time={event.time}
            titleText={event.titleText}
            descriptionText={event.descriptionText}
            status={event.status}
            icon={event.icon}
            timeFormat={itemTimeFormat}
            {relativeWithin}
            {now}
            locale={language}
            timeZone={zone}
            {statusDescription}
          >
            <slot name="content" item={event} index={row.index} />
          </TimelineItem>
        {/each}
      {/if}
    {/each}
    <slot />
  </ol>
  {#if collapsible && order === "desc"}
    <div class:bx--timeline__more={true}>
      <Button
        kind="ghost"
        size="sm"
        aria-expanded={expanded}
        aria-controls={listId}
        on:click={toggle}>{toggleText}</Button
      >
    </div>
  {/if}
</div>
