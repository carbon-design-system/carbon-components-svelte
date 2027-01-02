<script>
  /**
   * @template {import("../utils/lanes.js").ActivityEvent} [T=import("../utils/lanes.js").ActivityEvent]
   */

  /**
   * @slot {{ event: T; lane: import("../utils/lanes.js").ActivityLane }} event - A picture or a text in place of the `text` of an event, up to 20px high.
   */

  /**
   * @event {{ event: T | null; originalEvent: Event }} select Fires when the user picks an event, and with `null` when they press it again.
   */

  /** @restProps {div} */

  /**
   * Specify the people and agents, one lane each.
   * @type {ReadonlyArray<import("../utils/lanes.js").ActivityLane>}
   */
  export let lanes = [];

  /**
   * Specify what they did. Bars that would touch go below each other.
   * @type {ReadonlyArray<T>}
   */
  export let events = [];

  /**
   * Specify the current time, where open events end. A line marks it.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Specify the time range to show. Events outside it are left out. Defaults
   * to the earliest start and the latest end or `now`, with room for the text
   * of the last events.
   * @type {readonly [Date | number, Date | number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify moments to mark with a dashed line over all lanes, such as a
   * release. `x` is a time like an event's `start`. One outside the time range
   * is not drawn. `kind` sets the color. A marker without a `label` is not
   * told to screen readers.
   * @type {ReadonlyArray<import("../utils/lanes.js").ActivityMarker>}
   */
  export let markers = [];

  /**
   * Specify the id of the selected event. What came after it turns into an
   * outline.
   * @type {string | undefined}
   * @bindable writable
   */
  export let selected = undefined;

  /**
   * Set to `true` for a button that selects the events one after another, in
   * the order of their `start`. A click or a key in the chart stops it.
   */
  export let playable = false;

  /**
   * Set to `true` to play the events, and to `false` to stop. It starts after
   * the selected event. `select` does not fire for an event that is played.
   * @bindable writable
   */
  export let playing = false;

  /** Specify how long each event is selected while it plays, in milliseconds */
  export let playInterval = 1200;

  /** Specify the accessible name */
  export let label = "";

  /** Set to `true` to write times in UTC */
  export let utc = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the names of the play button, and the words that only screen
   * readers read, for the state of an event and before its cause.
   * @type {{ play?: string; pause?: string; proposed?: string; removed?: string; open?: string; because?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { afterUpdate, createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../../Button/Button.svelte";
  import UserAvatar from "../../UserAvatar/UserAvatar.svelte";
  import BuiltinPause from "../../icons/Pause.svelte";
  import BuiltinPlay from "../../icons/Play.svelte";
  import { getAvatarBackgroundColor } from "../../utils/avatar-color.js";
  import { getIconContext } from "../../utils/icon-context.js";
  import { resolveLayoutDirection } from "../../utils/inline-direction.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { placeMarks } from "../SpanWaterfall/mark-layout.js";
  import { getLaneLayout } from "../utils/lanes.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { timeTickFormat, timeTicks } from "../utils/time-ticks.js";

  const localeContext = getLocaleContext();

  // The axis before its width is known, such as in the server's HTML.
  const DEFAULT_WIDTH = 640;
  const TICK_WIDTH = 72;
  const TICK_GAP = 8;
  const TICK_CHARACTER = 7;
  /** Before the text of a tick. */
  const TICK_INSET = 4;
  /** A digit, the widest character of a time. */
  const DIGIT = 8.4;
  const MOMENT_PADDING = 6;
  const DAY = 86_400_000;
  /** Between the line of a marker and its label. */
  const MARKER_GAP = 6;
  const MARKER_ROW = 20;

  /** Keys that press a button, or move away from the chart. */
  const PASSED_KEYS = new Set([
    "Enter",
    " ",
    "Tab",
    "Shift",
    "Control",
    "Alt",
    "AltGraph",
    "Meta",
  ]);

  const { Pause = BuiltinPause, Play = BuiltinPlay } = getIconContext();
  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let axis = null;
  /** @type {null | HTMLDivElement} */
  let playRef = null;
  /** @type {"left" | "right"} */
  let playTooltipSide = "right";
  let width = DEFAULT_WIDTH;

  /** @type {Record<string, number>} */
  let textWidths = {};

  /**
   * The events with a picture and no text in the slot.
   * @type {ReadonlyArray<string>}
   */
  let pictureIds = [];

  let measureScheduled = false;

  /** @type {Record<string, number>} */
  let markerWidths = {};

  /** @type {Record<string, number>} */
  let momentWidths = {};

  /** @type {string | undefined} */
  let focusedId;

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;

  /**
   * The event that play selected last.
   * @type {string | undefined}
   */
  let playedId;

  /** @type {string | undefined} */
  let measured;

  function measure() {
    if (!ref) return;
    textWidths = readWidths(ref, "data-activity-text", textWidths);
    if ($$slots.event) readPictures(ref);
    markerWidths = readWidths(ref, "data-activity-marker", markerWidths);
    momentWidths = readWidths(ref, "data-activity-moment", momentWidths);
  }

  /** @param {HTMLElement} root */
  function readPictures(root) {
    const next = Array.from(
      /** @type {NodeListOf<HTMLElement>} */ (
        root.querySelectorAll("[data-activity-text]")
      ),
    )
      // `innerText` leaves out the `title` of an icon.
      .filter((text) => !(text.innerText ?? text.textContent)?.trim())
      .map((text) => text.getAttribute("data-activity-text") ?? "");
    if (next.join() !== pictureIds.join()) pictureIds = next;
  }

  /**
   * Measure again when the content of a slot changes its size, such as a
   * picture that loads.
   * @param {HTMLElement} node
   */
  function measureSlot(node) {
    if (!$$slots.event) return;
    const stop = observeResize(node, () => {
      if (measureScheduled) return;
      measureScheduled = true;
      tick().then(() => {
        measureScheduled = false;
        measure();
      });
    });
    return { destroy: stop };
  }

  /**
   * @param {HTMLElement} root
   * @param {string} attribute Holds the key of each text.
   * @param {Record<string, number>} known Returned when nothing changed.
   */
  function readWidths(root, attribute, known) {
    /** @type {Record<string, number>} */
    const next = {};
    let changed = false;
    for (const text of root.querySelectorAll(`[${attribute}]`)) {
      const key = text.getAttribute(attribute) ?? "";
      if (text.scrollWidth === 0) continue;
      // `scrollWidth` is rounded, maybe down.
      const size = text.scrollWidth + 1;
      next[key] = size;
      changed ||= size !== known[key];
    }
    return changed ? next : known;
  }

  onMount(() => {
    if (!axis) return;
    let current = true;
    document.fonts?.ready.then(() => {
      if (current) measure();
    });
    const stop = observeResize(axis, (size) => {
      // Hidden, such as in a tab that isn't open.
      if (size === 0) return;
      width = size;
      measure();
    });
    return () => {
      current = false;
      stop();
      clearTimeout(timer);
    };
  });

  /** Follow `playing`, `selected` and `events`, which the page can set too. */
  function syncPlay() {
    if (playing && !timer) {
      playedId = undefined;
      timer = setTimeout(playNext);
      return;
    }
    const isInterrupted =
      playedId !== undefined &&
      (selected !== playedId ||
        !bars.some(({ event }) => event.id === selected));
    if (playing && isInterrupted) playing = false;
    if (!playing) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  function playNext() {
    const order = bars
      .map(({ event }) => event)
      .sort((a, b) => Number(a.start) - Number(b.start));
    const index = order.findIndex((event) => event.id === selected);
    const isOver = playedId !== undefined && index === order.length - 1;
    const next = order[(index + 1) % order.length];
    if (isOver || !next) {
      playing = false;
      return;
    }
    timer = setTimeout(playNext, playInterval);
    playedId = next.id;
    selected = next.id;
    // Tab goes to it, not back to the one that had the focus before.
    focusedId = next.id;
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!playing || PASSED_KEYS.has(event.key)) return;
    if (event.key === "Escape") {
      // A Modal around the chart stays open.
      event.preventDefault();
      event.stopPropagation();
    }
    playing = false;
  }

  /** At the end side, where the tooltip covers no lane. */
  function placePlayTooltip() {
    playTooltipSide =
      resolveLayoutDirection(undefined, playRef) === "rtl" ? "left" : "right";
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    // The icon that was clicked is gone from the button by now.
    if (playRef && event.composedPath().includes(playRef)) return;
    playing = false;
  }

  afterUpdate(() => {
    syncPlay();
    const texts = JSON.stringify([
      bars.map(({ event }) => [event.id, event.text]),
      named.map((marker) => marker.label),
      moment?.text,
    ]);
    if (measured === texts) return;
    measured = texts;
    measure();
  });

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layout = getLaneLayout({
    lanes,
    events,
    now,
    domain,
    selectedId: selected,
    width,
    textWidths,
    pictureIds,
  });
  $: nowAt = now === undefined ? undefined : layout.map(now);
  $: placed = placeMarkers(markers, layout, width, markerWidths);
  $: named = placed.filter((marker) => marker.label);
  $: markerRows =
    named.length > 0 ? 1 + Math.max(...placed.map(({ row }) => row)) : 0;
  $: axisTicks = toTicks(layout, width, effectiveLocale, utc);
  $: timeOfDay = getDateTimeFormatter(effectiveLocale, {
    hour: "numeric",
    minute: "2-digit",
    ...(layout.domain[1] - layout.domain[0] > DAY && {
      month: "short",
      day: "numeric",
    }),
    timeZone: utc ? "UTC" : undefined,
  });
  $: words = {
    proposed: "proposed",
    removed: "taken back",
    open: "in progress",
    because: "because of",
    play: "Play",
    pause: "Pause",
    ...translations,
  };
  $: bars = layout.lanes.flatMap((lane) => lane.bars);
  $: selectedBar = bars.find((bar) => bar.event.id === selected);
  $: moment = selectedBar
    ? toMoment(
        selectedBar.event,
        layout,
        axisTicks.interval === "second"
          ? timeTickFormat("second", effectiveLocale, { utc })
          : (time) => timeOfDay.format(time),
        width,
        momentWidths,
      )
    : undefined;
  $: tabStop = Math.max(
    0,
    bars.findIndex((bar) => bar.event.id === (focusedId ?? selected)),
  );
  $: hueOf = (/** @type {import("../utils/lanes.js").ActivityLane} */ lane) =>
    lane.color ?? (lane.icon ? "blue" : getAvatarBackgroundColor(lane.name));
  $: nameOf = (
    /** @type {import("../utils/lanes.js").ActivityLane} */ lane,
    /** @type {import("../utils/lanes.js").ActivityEvent} */ event,
  ) => {
    const cause = events.find((other) => other.id === event.because);
    const { state = "done" } = event;
    return [
      timeOfDay.format(event.start),
      `${lane.name}: ${event.label ?? event.text}`,
      state === "done" ? "" : words[state],
      cause ? `${words.because} ${cause.label ?? cause.text}` : "",
    ]
      .filter(Boolean)
      .join(", ");
  };

  /**
   * The most ticks whose texts don't touch.
   * @param {Pick<typeof layout, "domain" | "map">} layout
   * @param {number} width
   * @param {string | undefined} locale
   * @param {boolean} utc
   */
  function toTicks({ domain, map }, width, locale, utc) {
    let count = Math.max(2, Math.floor(width / (TICK_WIDTH + TICK_GAP)));
    for (; ; count -= 1) {
      const { interval, values } = timeTicks(domain[0], domain[1], count, {
        utc,
      });
      const write = timeTickFormat(interval, locale, { utc });
      const marks = values.map((time) => ({
        time,
        x: map(time),
        text: write(time),
      }));
      const fits = marks.every(
        ({ x, text }, index) =>
          index === marks.length - 1 ||
          x + text.length * TICK_CHARACTER + TICK_GAP <= marks[index + 1].x,
      );
      if (fits || count <= 1) return { interval, marks };
    }
  }

  /**
   * The line of the selected event, and the label with its time on the axis.
   * @param {import("../utils/lanes.js").ActivityEvent} event
   * @param {Pick<typeof layout, "map">} layout
   * @param {(time: number) => string} write
   * @param {number} width
   * @param {Record<string, number>} widths
   */
  function toMoment({ start: time }, { map }, write, width, widths) {
    const text = write(Number(time));
    const size = widths[text] ?? text.length * DIGIT + 2 * MOMENT_PADDING;
    // An event that began before the axis has its line at the start.
    const x = Math.max(0, Math.min(map(time), width - 2));
    const start = Math.max(0, Math.min(x + 1 - size / 2, width - size));
    return { text, x, start, end: start + size };
  }

  /**
   * Whether the label of the selected event touches a tick.
   * @param {{ x: number; text: string }} tick
   * @param {{ start: number; end: number } | undefined} label
   */
  function isUnder({ x, text }, label) {
    if (!label) return false;
    const end = x + TICK_INSET + text.length * DIGIT;
    return x < label.end && end + TICK_INSET > label.start;
  }

  /**
   * @param {typeof markers} given
   * @param {Pick<typeof layout, "domain" | "map">} layout
   * @param {number} width
   * @param {Record<string, number>} widths
   */
  function placeMarkers(given, { domain: [from, to], map }, width, widths) {
    const inside = given
      .filter(({ x }) => Number(x) >= from && Number(x) <= to)
      .map(({ x: time, label: text = "", kind }) => {
        // A line of 1px, or 2px with a color, stays on the axis at its end.
        const x = Math.min(map(time), width - (kind ? 2 : 1));
        const room = Math.max(x, width - x) - MARKER_GAP;
        return {
          time,
          label: text,
          kind,
          x,
          width: Math.min(room, widths[text] ?? text.length * TICK_CHARACTER),
        };
      })
      .sort((a, b) => a.x - b.x);
    return placeMarks(inside, width, 0);
  }

  /**
   * @param {T} event
   * @param {Event} originalEvent
   */
  function select(event, originalEvent) {
    // While it plays, the event under the pointer may just have been selected.
    const picked = playing || event.id !== selected;
    playedId = undefined;
    selected = picked ? event.id : undefined;
    dispatch("select", { event: picked ? event : null, originalEvent });
  }
</script>

<div class:bx--viz-lanes__box={true}>
  <div
    bind:this={ref}
    role="group"
    aria-label={label || undefined}
    {...$$restProps}
    class:bx--viz-lanes={true}
    class:bx--viz-lanes--marked={named.length > 0}
    use:rovingButtons={{
      enabled: true,
      selector: ".bx--viz-lanes__bar",
      orientation: "grid",
      getActiveIndex: () => tabStop,
      onMove: (index) => {
        focusedId = bars[index]?.event.id;
      },
    }}
    on:keydown={handleKeydown}
    on:click={handleClick}
  >
    {#if playable}
      <div bind:this={playRef} class:bx--viz-lanes__play={true}>
        <Button
          kind="ghost"
          size="small"
          icon={playing ? Pause : Play}
          iconDescription={playing ? words.pause : words.play}
          tooltipAlign={playTooltipSide}
          disabled={bars.length === 0}
          on:mouseenter={placePlayTooltip}
          on:focus={placePlayTooltip}
          on:click={() => {
            playing = !playing;
          }}
        />
      </div>
    {/if}
    <div class:bx--viz-lanes__head={true} aria-hidden="true">
      <div bind:this={axis} class:bx--viz-lanes__axis={true}>
        {#each axisTicks.marks as { time, x, text } (time)}
          {#if x + TICK_WIDTH <= width && !isUnder({ x, text }, moment)}
            <span
              class:bx--viz-lanes__tick={true}
              style:inset-inline-start="{(x / width) * 100}%">{text}</span
            >
          {/if}
        {/each}
        {#if moment}
          <span
            class:bx--viz-lanes__moment={true}
            class:bx--viz-lanes__moment--played={selected === playedId}
            data-activity-moment={moment.text}
            style:inset-inline-start="{(moment.start / width) * 100}%"
            >{moment.text}</span
          >
        {/if}
      </div>
    </div>
    {#if named.length > 0}
      <ul class:bx--visually-hidden={true}>
        <!-- eslint-disable svelte/no-index-key -- a marker has no id -->
        {#each named as { time, label: text }, i (i)}
          <!-- eslint-enable svelte/no-index-key -->
          <li>{timeOfDay.format(time)}, {text}</li>
        {/each}
      </ul>
    {/if}
    <div class:bx--viz-lanes__body={true}>
      <div class:bx--viz-lanes__back={true} aria-hidden="true">
        {#each axisTicks.marks as { time, x } (time)}
          <span
            class:bx--viz-lanes__grid={true}
            style:inset-inline-start="{(x / width) * 100}%"
          ></span>
        {/each}
        <!-- eslint-disable svelte/no-index-key -- a marker has no id -->
        {#each placed as { x, row, kind }, i (i)}
          <!-- eslint-enable svelte/no-index-key -->
          <span
            class:bx--viz-lanes__marker={true}
            class:bx--viz-lanes__marker--error={kind === "error"}
            class:bx--viz-lanes__marker--warning={kind === "warning"}
            class:bx--viz-lanes__marker--success={kind === "success"}
            class:bx--viz-lanes__marker--info={kind === "info"}
            style:inset-inline-start="{(x / width) * 100}%"
            style:inset-block-end="{markerRows > 0
              ? -(row + 1) * MARKER_ROW
              : 0}px"
          ></span>
        {/each}
        {#if nowAt !== undefined && nowAt >= 0 && nowAt <= width}
          <span
            class:bx--viz-lanes__now={true}
            class:bx--viz-lanes__now--past={selectedBar !== undefined}
            style:inset-inline-start="{(nowAt / width) * 100}%"
          ></span>
        {/if}
        {#if moment}
          <span
            class:bx--viz-lanes__moment-line={true}
            class:bx--viz-lanes__moment--played={selected === playedId}
            style:inset-inline-start="{(moment.x / width) * 100}%"
          ></span>
        {/if}
        <svg class:bx--viz-lanes__links={true} {width} height={layout.height}>
          {#each layout.links as { id, d } (id)}
            <path {d} />
          {/each}
        </svg>
      </div>
      {#each layout.lanes as row (row.lane.id)}
        <div class:bx--viz-lanes__lane={true} style:block-size="{row.height}px">
          <div class:bx--viz-lanes__who={true} title={row.lane.name}>
            {#if row.lane.icon && !row.lane.color}
              <span class:bx--viz-lanes__icon={true}>
                <svelte:component this={row.lane.icon} size={20} />
              </span>
            {:else}
              <UserAvatar
                size="sm"
                name={row.lane.name}
                backgroundColor={hueOf(row.lane)}
                icon={row.lane.icon}
                image={row.lane.image}
                initials={row.lane.initials}
                imageDescription=""
              />
            {/if}
            <span class:bx--viz-lanes__name={true}>{row.lane.name}</span>
          </div>
          <ul class:bx--viz-lanes__bars={true} aria-label={row.lane.name}>
            {#each row.bars as bar (bar.event.id)}
              <li>
                <button
                  type="button"
                  class:bx--viz-lanes__bar={true}
                  class:bx--viz-lanes__bar--proposed={bar.event.state ===
                    "proposed"}
                  class:bx--viz-lanes__bar--removed={bar.event.state ===
                    "removed"}
                  class:bx--viz-lanes__bar--open={bar.event.state === "open"}
                  class:bx--viz-lanes__bar--marked={bar.event.marked}
                  class:bx--viz-lanes__bar--later={bar.later}
                  class:bx--viz-lanes__bar--picture={pictureIds.includes(
                    bar.event.id,
                  )}
                  aria-label={nameOf(row.lane, bar.event)}
                  aria-pressed={bar.event.id === selected}
                  tabindex={bars[tabStop] === bar ? 0 : -1}
                  style:--bx-viz-color="var(--ccs-user-avatar-{hueOf(
                    row.lane,
                  )})"
                  style:inset-block-start="{bar.y - row.y}px"
                  style:inset-inline-start="{(bar.x / width) * 100}%"
                  style:inline-size="{(bar.width / width) * 100}%"
                  on:focus={() => {
                    focusedId = bar.event.id;
                  }}
                  on:click={(event) => select(bar.event, event)}
                >
                  <span
                    class:bx--viz-lanes__text={true}
                    class:bx--viz-lanes__text--slot={$$slots.event}
                    data-activity-text={bar.event.id}
                    use:measureSlot
                    ><slot name="event" event={bar.event} lane={row.lane}
                      >{bar.event.text}</slot
                    ></span
                  >
                </button>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
    {#if named.length > 0}
      <div class:bx--viz-lanes__foot={true} aria-hidden="true">
        <div
          class:bx--viz-lanes__marker-labels={true}
          style:block-size="{markerRows * MARKER_ROW}px"
        >
          <!-- eslint-disable svelte/no-index-key -- a marker has no id -->
          {#each named as { x, row, before, kind, label: text }, i (i)}
            {@const start = before ? undefined : x + MARKER_GAP}
            {@const end = before ? width - x + MARKER_GAP : undefined}
            <!-- eslint-enable svelte/no-index-key -->
            <span
              class:bx--viz-lanes__marker-label={true}
              class:bx--viz-lanes__marker-label--error={kind === "error"}
              data-activity-marker={text}
              style:inset-block-start="{row * MARKER_ROW}px"
              style:inset-inline-start={start && `${(start / width) * 100}%`}
              style:inset-inline-end={end && `${(end / width) * 100}%`}
              style:max-inline-size="{(1 - (start ?? end ?? 0) / width) * 100}%"
              use:overflowTitle={{ lazy: true }}>{text}</span
            >
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>
