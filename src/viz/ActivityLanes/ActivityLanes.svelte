<script>
  /**
   * @event {{ event: import("../utils/lanes.js").ActivityEvent | null; originalEvent: Event }} select Fires when the user picks an event, and with `null` when they press it again.
   */

  /** @restProps {div} */

  /**
   * Specify the people and agents, one lane each.
   * @type {ReadonlyArray<import("../utils/lanes.js").ActivityLane>}
   */
  export let lanes = [];

  /**
   * Specify what they did. Bars that would touch go below each other.
   * @type {ReadonlyArray<import("../utils/lanes.js").ActivityEvent>}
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
   * Specify the id of the selected event. What came after it turns into an
   * outline.
   * @type {string | undefined}
   * @bindable writable
   */
  export let selected = undefined;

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
   * Override the words that only screen readers read, for the state of an
   * event and before its cause.
   * @type {{ proposed?: string; removed?: string; open?: string; because?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { afterUpdate, createEventDispatcher, onMount } from "svelte";
  import UserAvatar from "../../UserAvatar/UserAvatar.svelte";
  import { getAvatarBackgroundColor } from "../../utils/avatar-color.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLaneLayout } from "../utils/lanes.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { timeTickFormat, timeTicks } from "../utils/time-ticks.js";

  // The axis before its width is known, such as in the server's HTML.
  const DEFAULT_WIDTH = 640;
  const TICK_WIDTH = 72;
  const TICK_GAP = 8;
  const TICK_CHARACTER = 7;
  const DAY = 86_400_000;

  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let axis = null;
  let width = DEFAULT_WIDTH;

  /** @type {Record<string, number>} */
  let textWidths = {};

  /** @type {string | undefined} */
  let focusedId;

  /** @type {string | undefined} */
  let measured;

  function measure() {
    if (!ref) return;
    /** @type {Record<string, number>} */
    const next = {};
    let changed = false;
    for (const text of ref.querySelectorAll("[data-activity-text]")) {
      const id = text.getAttribute("data-activity-text") ?? "";
      if (text.scrollWidth === 0) continue;
      // `scrollWidth` is rounded, maybe down.
      const size = text.scrollWidth + 1;
      next[id] = size;
      changed ||= size !== textWidths[id];
    }
    if (changed) textWidths = next;
  }

  onMount(() => {
    if (!axis) return;
    let current = true;
    document.fonts?.ready.then(() => {
      if (current) measure();
    });
    const stop = observeResize(axis, (size) => {
      width = size || DEFAULT_WIDTH;
      measure();
    });
    return () => {
      current = false;
      stop();
    };
  });

  afterUpdate(() => {
    const texts = JSON.stringify(
      bars.map(({ event }) => [event.id, event.text]),
    );
    if (measured === texts) return;
    measured = texts;
    measure();
  });

  $: layout = getLaneLayout({
    lanes,
    events,
    now,
    domain,
    selectedId: selected,
    width,
    textWidths,
  });
  $: nowAt = now === undefined ? undefined : layout.map(now);
  $: tickMarks = toTickMarks(layout, width, locale, utc);
  $: timeOfDay = getDateTimeFormatter(locale, {
    hour: "2-digit",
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
    ...translations,
  };
  $: bars = layout.lanes.flatMap((lane) => lane.bars);
  $: selectedBar = bars.find((bar) => bar.event.id === selected);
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
  function toTickMarks({ domain, map }, width, locale, utc) {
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
      if (fits || count <= 1) return marks;
    }
  }

  /**
   * @param {import("../utils/lanes.js").ActivityEvent} event
   * @param {Event} originalEvent
   */
  function select(event, originalEvent) {
    const picked = event.id !== selected;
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
    use:rovingButtons={{
      enabled: true,
      selector: ".bx--viz-lanes__bar",
      orientation: "grid",
      getActiveIndex: () => tabStop,
      onMove: (index) => {
        focusedId = bars[index]?.event.id;
      },
    }}
  >
    <div class:bx--viz-lanes__head={true} aria-hidden="true">
      <div bind:this={axis} class:bx--viz-lanes__axis={true}>
        {#each tickMarks as { time, x, text } (time)}
          {#if x + TICK_WIDTH <= width}
            <span
              class:bx--viz-lanes__tick={true}
              style:inset-inline-start="{(x / width) * 100}%">{text}</span
            >
          {/if}
        {/each}
      </div>
    </div>
    <div class:bx--viz-lanes__body={true}>
      <div class:bx--viz-lanes__back={true} aria-hidden="true">
        {#each tickMarks as { time, x } (time)}
          <span
            class:bx--viz-lanes__grid={true}
            style:inset-inline-start="{(x / width) * 100}%"
          ></span>
        {/each}
        {#if nowAt !== undefined && nowAt >= 0 && nowAt <= width}
          <span
            class:bx--viz-lanes__now={true}
            class:bx--viz-lanes__now--past={selectedBar !== undefined}
            style:inset-inline-start="{(nowAt / width) * 100}%"
          ></span>
        {/if}
        {#if selectedBar}
          <span
            class:bx--viz-lanes__now={true}
            style:inset-inline-start="{(selectedBar.x / width) * 100}%"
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
                    data-activity-text={bar.event.id}>{bar.event.text}</span
                  >
                </button>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </div>
</div>
