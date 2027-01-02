<script>
  /**
   * @template {import("../utils/messages.js").SequenceParticipant} [Participant=import("../utils/messages.js").SequenceParticipant]
   * @template {import("../utils/messages.js").SequenceMessage} [Message=import("../utils/messages.js").SequenceMessage]
   */

  /** @typedef {import("../utils/side-columns.js").SideColumn} MessageSequenceColumn */

  /**
   * @event {{ message: Message; originalEvent: Event }} select Fires when a message is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{ participant: Participant }} - What stands above the name of a column, such as an avatar.
   * @slot {{ message: Message; backward: boolean }} sign - What stands at the receiver in place of the arrow. The arrow stays for a message without an element here. `backward` is `true` when the line runs to the start.
   * @slot {{ message: Message }} message - What stands beside the line in place of the label.
   * @slot {{ message: Message; column: MessageSequenceColumn; value: any; formattedValue: string }} cell - What stands in a cell of `columns`, such as a status. Screen readers hear the value instead, so put nothing to press in it.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `messages`.
   */

  /** @restProps {div} */

  /**
   * Specify who takes part, one column each.
   * @type {ReadonlyArray<Participant>}
   */
  export let participants = [];

  /**
   * Specify the messages in the order they were sent, one row each. One from
   * or to somebody who isn't in `participants` is left out.
   * @type {ReadonlyArray<Message>}
   */
  export let messages = [];

  /**
   * Specify when participants are busy, drawn as bars down their columns.
   * @type {ReadonlyArray<import("../utils/messages.js").SequenceWork>}
   */
  export let work = [];

  /**
   * Specify the values to write beside the messages. They are read from the
   * messages by `key`, and stand after them, or before with `place: "start"`.
   * @type {ReadonlyArray<MessageSequenceColumn>}
   */
  export let columns = [];

  /**
   * Set to `false` to leave the texts off the lines, such as when they are in
   * one of the `columns`. Screen readers still read them.
   */
  export let labels = true;

  /**
   * Specify how long a silence has to be to show as a gap with its length, in
   * milliseconds. Without it there are no gaps.
   * @type {number | undefined}
   */
  export let gapAfter = undefined;

  /**
   * Specify the current time, where open messages and unfinished work end. A
   * line below the last message marks it, and the end stays in view.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /** Specify the accessible name */
  export let label = "";

  /**
   * Specify the ids of the messages to keep dark, such as one thread. The
   * rest is set back.
   * @type {ReadonlyArray<Message["id"]> | undefined}
   */
  export let highlight = undefined;

  /** Set to `true` to make messages selectable */
  export let selectable = false;

  /**
   * Specify the selected message id.
   * @type {Message["id"] | undefined}
   */
  export let selected = undefined;

  /**
   * Specify the height above which the messages scroll under the names.
   * Numbers are treated as pixels; strings accept any CSS length.
   * @type {number | string | undefined}
   */
  export let maxHeight = undefined;

  /**
   * Specify the narrowest a column may be, in pixels. Where the columns don't
   * fit, the chart scrolls sideways.
   */
  export let minColumnWidth = 128;

  /**
   * Specify how times are written. Messages that are seconds apart need
   * `{ timeStyle: "medium" }`.
   * @type {Intl.DateTimeFormatOptions}
   */
  export let timeFormat = { timeStyle: "short" };

  /** Set to `true` to write times in UTC */
  export let utc = false;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `messages` */
  export let emptyText = "No data";

  /**
   * Override the header of the times, which shows with `columns`, and the
   * words that only screen readers read: between the sender and the receiver,
   * for a message that waits for an answer, and after the length of a silence.
   * @type {{ time?: string; to?: string; open?: string; later?: string }}
   */
  export let translations = {};

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { afterUpdate, createEventDispatcher } from "svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import { toCssLength } from "../../utils/css-length.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { formatDuration } from "../utils/format-compact.js";
  import { GAP_ROWS, layoutMessages } from "../utils/messages.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { scrollRegion } from "../utils/scroll-region.js";
  import { readCell, writeCell } from "../utils/side-columns.js";

  const localeContext = getLocaleContext();

  // A scroll position is a fraction of a pixel on some screens.
  const NEAR_END = 2;
  /** The key of the messages among the columns. */
  const FIELD = Symbol("field");

  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let scroller = null;
  /** @type {null | HTMLDivElement} */
  let head = null;
  let atEnd = true;
  let height = 0;
  let headHeight = 0;
  let focusedIndex = -1;
  let hoveredIndex = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layout = layoutMessages({
    participants,
    messages,
    work,
    now,
    minColumnWidth,
    gapAfter,
  });
  $: ready = !loading && !error && layout.rows.length > 0;
  $: words = {
    time: "Time",
    to: "to",
    open: "waiting for an answer",
    later: "later",
    ...translations,
  };
  // `null` is the messages.
  $: parts = [
    ...columns.filter(({ place }) => place === "start"),
    null,
    ...columns.filter(({ place }) => place !== "start"),
  ];
  $: fieldTrack = `minmax(${participants.length * minColumnWidth}px, 1fr)`;
  $: tracks = ["auto", ...parts.map((part) => (part ? "auto" : fieldTrack))];
  // Between two columns, so it covers no bar.
  $: gapPlace =
    participants.length > 1
      ? {
          start:
            ((Math.floor(participants.length / 2) - 0.5) /
              participants.length) *
            100,
          size: 100 / participants.length,
        }
      : { start: 50, size: 50 };
  $: clock = getDateTimeFormatter(effectiveLocale, {
    ...timeFormat,
    ...(utc && { timeZone: "UTC" }),
  });
  $: times = layout.rows.map(({ message }) => clock.format(message.at));
  // What the columns add to a sentence, without a text that is in it already.
  $: added = layout.rows.map(({ message }) =>
    columns
      .filter(({ key }) => key !== "label")
      .map((column) => ({
        header: column.header,
        text: writeCell(column, readCell(column, message), effectiveLocale),
      }))
      .filter(({ text }) => text !== "")
      .map(({ header, text }) => `, ${header}: ${text}`)
      .join(""),
  );
  $: kept = highlight && new Set(highlight);
  $: selectedIndex = layout.rows.findIndex(
    ({ message }) => message.id === selected,
  );
  $: tabStopIndex = Math.min(
    Math.max(focusedIndex === -1 ? selectedIndex : focusedIndex, 0),
    layout.rows.length - 1,
  );

  afterUpdate(() => {
    const next = scroller?.scrollHeight ?? 0;
    if (scroller && now !== undefined && atEnd && next !== height)
      scroller.scrollTop = next;
    height = next;
    headHeight = head?.offsetHeight ?? 0;
  });

  function onScroll() {
    if (!scroller) return;
    const { scrollHeight, scrollTop, clientHeight } = scroller;
    atEnd = scrollHeight - scrollTop - clientHeight <= NEAR_END;
  }

  /**
   * The parts of a row are in different columns, so CSS can't tell.
   * @param {number} index
   */
  function hover(index) {
    if (selectable && columns.length > 0) hoveredIndex = index;
  }

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {Message} message
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(message, index, originalEvent) {
    selected = selected === message.id ? undefined : message.id;
    focusedIndex = index;
    dispatch("select", { message, originalEvent });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-sequence={true}
  role={ready ? undefined : "group"}
  aria-label={(!ready && label) || undefined}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if loading}
    <SkeletonText lines={4} />
  {:else if error}
    <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
      <slot name="error">{errorText}</slot>
    </div>
  {:else if !ready}
    <div class:bx--viz-state={true}>
      <slot name="empty">{emptyText}</slot>
    </div>
  {:else}
    <div
      bind:this={scroller}
      class:bx--viz-sequence__scroll={true}
      style:max-block-size={toCssLength(maxHeight)}
      style:scroll-padding-block-start={headHeight
        ? `${headHeight}px`
        : undefined}
      use:scrollRegion={{ enabled: !selectable, label }}
      on:scroll={onScroll}
    >
      <div
        class:bx--viz-sequence__canvas={true}
        class:bx--viz-sequence__canvas--wide={columns.length > 0}
        class:bx--viz-sequence__canvas--selectable={columns.length > 0 &&
          selectable}
        style:grid-template-columns={columns.length > 0
          ? tracks.join(" ")
          : undefined}
        style:--bx-viz-gap={GAP_ROWS}
        style:--bx-viz-count={participants.length}
        style:--bx-viz-column={`${minColumnWidth}px`}
        style:--bx-viz-end={layout.end}
      >
        <div
          bind:this={head}
          class:bx--viz-sequence__corner={true}
          aria-hidden="true"
        >
          {#if columns.length > 0}<bdi>{words.time}</bdi>{/if}
        </div>
        {#each parts as column, n (column?.key ?? FIELD)}
          {#if column}
            <div
              class:bx--viz-sequence__header={true}
              class:bx--viz-sequence__header--after={column.place !== "start"}
              class:bx--viz-sequence__header--last={n === parts.length - 1}
              class:bx--viz-sequence__header--end={column.align === "end"}
              aria-hidden="true"
            >
              <bdi>{column.header}</bdi>
            </div>
          {:else}
            <ul class:bx--viz-sequence__cast={true}>
              {#each participants as participant (participant.id)}
                <li class:bx--viz-sequence__participant={true}>
                  <slot {participant} />
                  <span class:bx--viz-sequence__name={true} use:overflowTitle
                    >{participant.label}</span
                  >
                </li>
              {/each}
            </ul>
          {/if}
        {/each}
        <div class:bx--viz-sequence__times={true} aria-hidden="true">
          {#each layout.rows as { message, silence }, i (message.id)}
            <!-- svelte-ignore a11y-click-events-have-key-events -->
            <!-- svelte-ignore a11y-no-static-element-interactions -->
            <span
              class:bx--viz-sequence__time={true}
              class:bx--viz-sequence__part={columns.length > 0}
              class:bx--viz-sequence__part--late={silence !== undefined}
              class:bx--viz-sequence__part--hovered={hoveredIndex === i}
              class:bx--viz-sequence__part--selected={columns.length > 0 &&
                selectable &&
                message.id === selected}
              on:mouseenter={() => hover(i)}
              on:mouseleave={() => hover(-1)}
              on:click={selectable && columns.length > 0
                ? (event) => select(message, i, event)
                : undefined}
            >
              <bdi>{times[i] === times[i - 1] ? "" : times[i]}</bdi>
            </span>
          {/each}
          {#if now !== undefined}
            <span
              class:bx--viz-sequence__time={true}
              class:bx--viz-sequence__time--now={true}
            >
              <bdi>{clock.format(now)}</bdi>
            </span>
          {/if}
        </div>
        {#each parts as column, n (column?.key ?? FIELD)}
          {#if column}
            <div
              class:bx--viz-sequence__column={true}
              class:bx--viz-sequence__column--after={column.place !== "start"}
              class:bx--viz-sequence__column--last={n === parts.length - 1}
              class:bx--viz-sequence__column--end={column.align === "end"}
              aria-hidden="true"
            >
              {#each layout.rows as { message, silence }, i (message.id)}
                {@const value = readCell(column, message)}
                {@const formattedValue = writeCell(
                  column,
                  value,
                  effectiveLocale,
                )}
                <!-- The button of the row does the same for the keyboard. -->
                <!-- svelte-ignore a11y-click-events-have-key-events -->
                <!-- svelte-ignore a11y-no-static-element-interactions -->
                <div
                  class:bx--viz-sequence__part={true}
                  class:bx--viz-sequence__part--late={silence !== undefined}
                  class:bx--viz-sequence__part--back={kept &&
                    !kept.has(message.id)}
                  class:bx--viz-sequence__part--hovered={hoveredIndex === i}
                  class:bx--viz-sequence__part--selected={selectable &&
                    message.id === selected}
                  on:mouseenter={() => hover(i)}
                  on:mouseleave={() => hover(-1)}
                  on:click={selectable
                    ? (event) => select(message, i, event)
                    : undefined}
                >
                  <slot name="cell" {message} {column} {value} {formattedValue}
                    ><bdi>{formattedValue}</bdi></slot
                  >
                </div>
              {/each}
            </div>
          {:else}
            <div class:bx--viz-sequence__field={true}>
              <div class:bx--viz-sequence__back={true} aria-hidden="true">
                {#each layout.lives as bar (bar.key)}
                  <span
                    class:bx--viz-sequence__life={true}
                    class:bx--viz-sequence__life--silent={bar.silent}
                    style:--bx-viz-start={bar.pct}
                    style:--bx-viz-top={bar.top}
                    style:--bx-viz-length={bar.length}
                  ></span>
                {/each}
                {#each layout.works as bar (bar.key)}
                  <span
                    class:bx--viz-sequence__work={true}
                    style:--bx-viz-color={bar.color &&
                      `var(--ccs-user-avatar-${bar.color})`}
                    style:--bx-viz-start={bar.pct}
                    style:--bx-viz-top={bar.top}
                    style:--bx-viz-length={bar.length}
                  ></span>
                {/each}
                {#each layout.waits as bar (bar.key)}
                  <span
                    class:bx--viz-sequence__wait={true}
                    style:--bx-viz-start={bar.pct}
                    style:--bx-viz-top={bar.top}
                    style:--bx-viz-length={bar.length}
                  ></span>
                {/each}
                {#each layout.gaps as gap (gap.key)}
                  <span
                    class:bx--viz-sequence__gap={true}
                    style:--bx-viz-start={gapPlace.start}
                    style:--bx-viz-pct={gapPlace.size}
                    style:--bx-viz-top={gap.top}
                    ><bdi
                      >{formatDuration(gap.silence, {
                        locale: effectiveLocale,
                      })}</bdi
                    ></span
                  >
                {/each}
                {#if now !== undefined}
                  <span class:bx--viz-sequence__now={true}></span>
                {/if}
              </div>
              <ol
                class:bx--viz-sequence__messages={true}
                aria-label={label || undefined}
                use:rovingButtons={{
                  enabled: selectable,
                  selector: ".bx--viz-sequence__message",
                  orientation: "vertical",
                  getActiveIndex: () => tabStopIndex,
                  onMove: moveTo,
                }}
              >
                {#each layout.rows as row, i (row.message.id)}
                  {@const { message, side } = row}
                  {@const later =
                    row.silence === undefined
                      ? ""
                      : `${formatDuration(row.silence, { locale: effectiveLocale })} ${words.later}, `}
                  <li
                    class:bx--viz-sequence__row={true}
                    class:bx--viz-sequence__row--late={row.silence !==
                      undefined}
                    class:bx--viz-sequence__row--hovered={hoveredIndex === i}
                    class:bx--viz-sequence__row--selectable={selectable}
                    class:bx--viz-sequence__row--open={message.open}
                    class:bx--viz-sequence__row--back={kept &&
                      !kept.has(message.id)}
                    class:bx--viz-sequence__row--selected={selectable &&
                      message.id === selected}
                    on:mouseenter={() => hover(i)}
                    on:mouseleave={() => hover(-1)}
                  >
                    <svelte:element
                      this={selectable ? "button" : "div"}
                      role={selectable ? "button" : undefined}
                      type={selectable ? "button" : undefined}
                      class:bx--viz-sequence__message={true}
                      aria-pressed={selectable
                        ? message.id === selected
                        : undefined}
                      tabindex={selectable
                        ? i === tabStopIndex
                          ? 0
                          : -1
                        : undefined}
                      on:click={selectable
                        ? (/** @type {Event} */ event) =>
                            select(message, i, event)
                        : undefined}
                      on:focus={selectable
                        ? () => {
                            focusedIndex = i;
                          }
                        : undefined}
                    >
                      <span class:bx--visually-hidden={true}
                        >{later}{times[i]}, {row.from.label}
                        {words.to}
                        {row.to.label}{message.open
                          ? `, ${words.open}`
                          : ""}:{labels
                          ? ""
                          : ` ${message.label ?? ""}${added[i]}`}
                      </span>
                      {#if row.from !== row.to}
                        <span
                          class:bx--viz-sequence__line={true}
                          style:--bx-viz-start={row.startPct}
                          style:--bx-viz-pct={row.endPct - row.startPct}
                        ></span>
                        <span
                          class:bx--viz-sequence__sender={true}
                          style:--bx-viz-start={row.fromPct}
                        ></span>
                      {/if}
                      <span
                        class:bx--viz-sequence__sign={true}
                        class:bx--viz-sequence__sign--backward={row.backward}
                        style:--bx-viz-start={row.toPct}
                      >
                        <slot name="sign" {message} backward={row.backward} />
                        <svg
                          class:bx--viz-sequence__arrow={true}
                          width="10"
                          height="10"
                          viewBox="0 0 10 10"
                          aria-hidden="true"
                        >
                          <path
                            d={row.from === row.to
                              ? "M1 1H9V8H5V10L1.5 7.5L5 5V7H8V2H1Z"
                              : "M1 1L9 5L1 9Z"}
                          />
                        </svg>
                      </span>
                      {#if labels}
                        <span
                          class:bx--viz-sequence__text={true}
                          class:bx--viz-sequence__text--before={side ===
                            "before"}
                          class:bx--viz-sequence__text--over={side === "over"}
                          style:--bx-viz-start={side === "after"
                            ? row.endPct
                            : side === "before"
                              ? 100 - row.startPct
                              : row.startPct}
                          style:--bx-viz-pct={row.endPct - row.startPct}
                        >
                          <span class:bx--viz-sequence__words={true}>
                            <slot name="message" {message}>
                              <span
                                class:bx--viz-sequence__label={true}
                                use:overflowTitle>{message.label ?? ""}</span
                              >
                            </slot>
                          </span>
                        </span>
                      {/if}
                      {#if labels && columns.length > 0}
                        <span class:bx--visually-hidden={true}>{added[i]}</span>
                      {/if}
                    </svelte:element>
                  </li>
                {/each}
              </ol>
            </div>
          {/if}
        {/each}
      </div>
    </div>
  {/if}
</div>
