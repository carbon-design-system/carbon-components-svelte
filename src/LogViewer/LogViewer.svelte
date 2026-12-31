<script>
  /**
   * @typedef {"error" | "warn" | "info" | "debug"} LogViewerLevel
   * @typedef {object} LogViewerItem
   * @property {string} text - What was logged. It can have several lines, such as an error with its stack trace
   * @property {Date | number | string} [time] - When it was logged. A string is read as `new Date()` reads it, so give it a time zone, such as `"2026-12-03T10:47:11.204Z"`
   * @property {LogViewerLevel | (string & {})} [level] - A level other than the four is shown without a word
   * @property {string} [source] - What logged it, such as a service
   * @typedef {{ error: number; warn: number; info: number; debug: number }} LogViewerLevelCounts
   */

  /**
   * @template {LogViewerItem} [Item=LogViewerItem]
   */

  /**
   * @restProps {div}
   */

  /**
   * Specify what was logged, oldest first. Add to the end as more arrives.
   * The oldest can be dropped at any time. To change an item, replace it.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /** Specify the accessible name of the log, such as "Build output" */
  export let labelText = "Log";

  /**
   * Specify the height of the log as a CSS length. Use `"100%"` to fill a
   * parent that has a height.
   */
  export let height = "24rem";

  /**
   * Set to `false` to start at the oldest line and stay there, such as for a
   * log that is complete. Otherwise the log starts at the newest line and
   * follows it, until the reader scrolls up.
   */
  export let followEnd = true;

  /**
   * Whether the newest line is in view.
   * @bindable readonly
   */
  export let atEnd = true;

  /**
   * Set to `true` to wrap long lines. Otherwise they are cut at the end.
   * In a narrow log they always wrap.
   */
  export let wrapText = false;

  /**
   * Specify the IANA time zone of the times, such as `"Europe/Berlin"`. The
   * log doesn't name it, so say on the page which one it is.
   */
  export let timeZone = "UTC";

  /** @type {(level: LogViewerLevel) => string} */
  const defaultLevelText = (level) =>
    ({ error: "Error", warn: "Warn", info: "Info", debug: "Debug" })[level];

  /**
   * Specify the word for a level.
   * @type {(level: LogViewerLevel) => string}
   */
  export let levelText = defaultLevelText;

  /** @type {(count: number) => string} */
  const defaultNewItemsText = (count) => `${count} new`;

  /**
   * Specify the text of the button that goes to the newest line. It shows
   * once items arrive while the reader is further up.
   * @type {(count: number) => string}
   */
  export let newItemsText = defaultNewItemsText;

  /** Specify the text shown while there are no items to show */
  export let emptyText = "No lines";

  /**
   * Specify the least severe level to show. An item shows with all of its
   * lines. `"error"` and `"warn"` hide the items without one of the four
   * levels. By default, all items show.
   * @type {LogViewerLevel | undefined}
   */
  export let minLevel = undefined;

  /**
   * Return `true` for the items to show, such as those of one source. An item
   * shows with all of its lines. To show others, pass another function.
   * @type {((item: Item) => boolean) | undefined}
   */
  export let filter = undefined;

  /**
   * How many of the items that `filter` shows have each level, also those
   * that `minLevel` hides. Writes to this prop are overwritten.
   * @type {LogViewerLevelCounts}
   * @bindable readonly
   */
  export let levelCounts = { error: 0, warn: 0, info: 0, debug: 0 };

  /**
   * Mark this in the `text` of the items, without hiding the others. Case
   * and accents don't matter. The first item that has it, from the place the
   * reader is at, becomes the current match, and the log stops following.
   */
  export let searchText = "";

  /** With `searchText`, set to `true` to show only the items that have it */
  export let matchesOnly = false;

  /**
   * The items that have `searchText`, of those that `filter` and `minLevel`
   * show, oldest first. Writes to this prop are overwritten.
   * @type {ReadonlyArray<Item>}
   * @bindable readonly
   */
  export let matches = [];

  /**
   * The match the reader is at. Set it to go to another one.
   * @type {Item | null}
   * @bindable writable
   */
  export let currentMatch = null;

  /**
   * Obtain a reference to the element that scrolls.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Programmatically go to the next match of `searchText`, and from the last
   * one to the first.
   * @type {() => void}
   * @example
   * ```svelte
   * <LogViewer bind:this={log} {items} {searchText} />
   * <button on:click={() => log.nextMatch()}>Next match</button>
   * ```
   */
  export function nextMatch() {
    stepMatch(1);
  }

  /**
   * Programmatically go to the previous match of `searchText`, and from the
   * first one to the last.
   * @type {() => void}
   * @example
   * ```svelte
   * <LogViewer bind:this={log} {items} {searchText} />
   * <button on:click={() => log.previousMatch()}>Previous match</button>
   * ```
   */
  export function previousMatch() {
    stepMatch(-1);
  }

  import { onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import VirtualList from "../VirtualList/VirtualList.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { findAllText } from "../utils/find-text.js";
  import { toGraphemes } from "../utils/grapheme-count.js";
  import { VIRTUAL_INDEX_ATTRIBUTE } from "../utils/height-measurer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { isTimeZone, zonedParts } from "../utils/zoned-time.js";
  import { createLogView, LOG_LEVELS, splitMarks } from "./log-view.js";

  const { ArrowDown = BuiltinArrowDown } = getIconContext();

  /** Characters: "10:47:11.204", a source, and the gap after a column. */
  const TIME_WIDTH = 12;
  const SOURCE_WIDTH = 18;
  const SOURCE_END = 8;
  const GAP = 2;

  /** The button with the number of new lines covers this much of the end. */
  const BUTTON_SPACE = 64;

  /** How many characters of a match are announced, and how many before it. */
  const SPOKEN = 200;
  const SPOKEN_BEFORE = 60;

  /** @type {import("./log-view.js").LogView<Item>} */
  const view = createLogView();
  const announcer = createAnnouncerChannel(() => ref);

  /** @type {undefined | VirtualList<import("./log-view.js").LogRow<Item>>} */
  let list;
  /** @type {import("./log-view.js").LogRow<Item>[]} */
  let rows = [];
  let following = true;

  /**
   * Where the reader was when the search began, or went to a match.
   * @type {Item | null}
   */
  let origin = null;
  /**
   * The match that shows, to tell one the page sets from it.
   * @type {Item | null}
   */
  let placedMatch = null;
  let prevSearchText = "";
  let prevSearched = false;
  let prevMinLevel = minLevel;
  let prevMatchesOnly = matchesOnly;
  /** Only the last of several moves places the log. */
  let moves = 0;

  onMount(() => {
    if (currentMatch) move(null, currentMatch);
    return announcer.connect();
  });

  $: update(items, filter, minLevel, searchText, matchesOnly);
  $: if (currentMatch !== placedMatch) goTo(currentMatch);

  /**
   * @param {ReadonlyArray<Item>} items
   * @param {((item: Item) => boolean) | undefined} filter
   * @param {LogViewerLevel | undefined} minLevel
   * @param {string} searchText
   * @param {boolean} matchesOnly
   */
  function update(items, filter, minLevel, searchText, matchesOnly) {
    const state = view.update(items, {
      filter,
      minLevel,
      searchText,
      matchesOnly,
    });
    const searched = searchText !== prevSearchText;
    const filtered =
      state.refiltered ||
      minLevel !== prevMinLevel ||
      matchesOnly !== prevMatchesOnly ||
      (searched && matchesOnly);
    prevSearchText = searchText;
    prevMinLevel = minLevel;
    prevMatchesOnly = matchesOnly;

    // The lines in the page are still the ones from before.
    const place = searched || filtered ? readPlace() : null;
    rows = state.rows;
    matches = state.matches;
    levelCounts = state.levelCounts;

    /** @type {Item | null} */
    let match = currentMatch;
    if (matches.length === 0) {
      match = null;
    } else if (searched || state.replaced) {
      if (searched && !prevSearched) origin = place?.item ?? null;
      if (!match || match === placedMatch || !matches.includes(match)) {
        match = view.closestMatch(
          (origin && view.has(origin) ? origin : null) ??
            (followEnd ? items[items.length - 1] : items[0]),
        );
      }
    } else if (match && !matches.includes(match)) {
      match = view.has(match) ? view.closestMatch(match) : null;
    } else if (!match && filtered && origin) {
      match = view.closestMatch(origin);
    }
    if (!searchText.trim()) origin = null;
    prevSearched = searchText.trim() !== "";

    const moved = match !== placedMatch;
    placedMatch = match;
    currentMatch = match;
    if (!ref) return;
    const hold = filtered && !(followEnd && following) ? place : null;
    if (hold || (moved && match)) move(hold, moved ? match : null);
  }

  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));

  $: zone = isTimeZone(timeZone) ? timeZone : "UTC";

  $: hasTime = items.some((item) => item.time !== undefined);
  $: hasLevel = items.some((item) => isLevel(item.level));
  $: hasSource = items.some((item) => item.source);
  $: levelWidth = Math.max(
    ...LOG_LEVELS.map((level) => levelText(level).length),
  );
  $: indent =
    (hasTime ? TIME_WIDTH + GAP : 0) +
    (hasLevel ? levelWidth + GAP : 0) +
    (hasSource ? SOURCE_WIDTH + GAP : 0);

  /**
   * The newest item that was in view, which newer ones are counted from.
   * @type {Item | undefined}
   */
  let seen = items[items.length - 1];
  $: noteSeen(items, atEnd);
  $: newCount = atEnd ? 0 : countNew(rows, seen);

  /**
   * @param {ReadonlyArray<Item>} items
   * @param {boolean} _ Whether the end was in view before `items` came
   */
  async function noteSeen(items, _) {
    await tick();
    if (atEnd) seen = items[items.length - 1];
  }

  /**
   * @param {import("./log-view.js").LogRow<Item>[]} _ What `view` counts in
   * @param {Item | undefined} item
   */
  const countNew = (_, item) => view.countAfter(item);

  /**
   * The line in view that a change of what shows keeps in its place: the
   * current match, or else the one at the top.
   */
  function readPlace() {
    if (!ref || rows.length === 0) return null;
    const box = ref.getBoundingClientRect();
    /** @type {{ item: Item; key: number; offset: number } | null} */
    let first = null;
    for (const node of ref.querySelectorAll(`[${VIRTUAL_INDEX_ATTRIBUTE}]`)) {
      const row = rows[Number(node.getAttribute(VIRTUAL_INDEX_ATTRIBUTE))];
      const { top, bottom } = node.getBoundingClientRect();
      if (!row || bottom <= box.top + 1) continue;
      if (top >= box.bottom) break;
      const place = { item: row.item, key: row.key, offset: top - box.top };
      if (row.item === placedMatch) return place;
      first ??= place;
    }
    return first;
  }

  /**
   * Where the current match is, or `null` when its line isn't in the page.
   */
  function readMark() {
    const mark = ref?.querySelector(".bx--log-viewer__mark--current");
    const node = mark?.closest(`[${VIRTUAL_INDEX_ATTRIBUTE}]`);
    if (!ref || !mark || !node) return null;
    const box = ref.getBoundingClientRect();
    const line = node.getBoundingClientRect();
    const { top, bottom } = mark.getBoundingClientRect();
    return {
      offset: line.top - box.top,
      inLine: top - line.top,
      visible: top >= box.top && bottom <= box.bottom - BUTTON_SPACE,
    };
  }

  /**
   * Place the log before the browser paints what changed.
   * @param {ReturnType<typeof readPlace>} place What to keep where it was
   * @param {Item | null} match The match to show
   */
  async function move(place, match) {
    const id = ++moves;
    if (match) following = false;
    await tick();
    if (id !== moves || !list || !ref) return;

    if (place) {
      let index = rows.findIndex((row) => row.key === place.key);
      if (index === -1) {
        const item = view.closestShown(place.item);
        index = rows.findIndex((row) => row.item === item);
      }
      if (index !== -1) {
        const { offset } = place;
        await list.scrollToIndex(index, { block: "start", offset });
        if (id !== moves) return;
        following = false;
      }
    }
    if (!match) return;

    const line = view.matchRow(match);
    const index = line ? rows.indexOf(line) : -1;
    if (index === -1) return;
    let mark = readMark();
    if (!mark?.visible) {
      await list.scrollToIndex(index, { block: "center" });
      if (id !== moves || !ref) return;
      mark = readMark();
    }
    if (mark && !mark.visible && mark.inLine > ref.clientHeight / 2) {
      // Far down in a line whose height the list knows from the next frame on.
      await nextFrame();
      await nextFrame();
      if (id !== moves || !ref) return;
      mark = readMark();
    }
    if (!mark) return;
    // From here on the mark stays where it is while the lines are measured.
    const offset = mark.visible
      ? mark.offset
      : ref.clientHeight / 3 - mark.inLine;
    await list.scrollToIndex(index, { block: "start", offset });
    if (id === moves) following = false;
  }

  const nextFrame = () => new Promise(requestAnimationFrame);

  /** @param {Item | null} match */
  function goTo(match) {
    placedMatch = match && matches.includes(match) ? match : null;
    currentMatch = placedMatch;
    if (!placedMatch) return;
    origin = placedMatch;
    if (ref) move(null, placedMatch);
  }

  /** @param {-1 | 1} by */
  function stepMatch(by) {
    if (matches.length === 0) return;
    const { length } = matches;
    let index = currentMatch ? matches.indexOf(currentMatch) + by : -1;
    if (!currentMatch) {
      const item = readPlace()?.item;
      const closest = item ? view.closestMatch(item) : null;
      index = closest ? matches.indexOf(closest) : 0;
    }
    const match = matches[(index + length) % length];
    if (match === currentMatch) move(null, match);
    else goTo(match);
    announceMatch(match);
  }

  /** @param {Item} match */
  function announceMatch(match) {
    const text = view.matchRow(match)?.text ?? "";
    const at = findAllText(text, searchText, 1)[0]?.[0] ?? 0;
    const start = Math.max(
      0,
      Math.min(at - SPOKEN_BEFORE, text.length - SPOKEN),
    );
    announcer.announce(
      [
        isLevel(match.level) ? levelText(match.level) : "",
        text.slice(start, start + SPOKEN).trim(),
      ]
        .filter(Boolean)
        .join(", "),
    );
  }

  /**
   * The parts of a line, with the places that have the search text.
   * @param {import("./log-view.js").LogRow<Item>} row
   * @param {string} searchText
   * @param {import("./log-view.js").LogRow<Item> | null} currentRow
   */
  function partsOf(row, searchText, currentRow) {
    let first = row === currentRow;
    return splitMarks(row.text, searchText).map((part) => {
      const current = part.mark && first;
      if (current) first = false;
      return { ...part, current };
    });
  }

  $: currentRow = rowOfMatch(currentMatch, searchText);

  /**
   * @param {Item | null} match
   * @param {string} _ What `view` searches for
   */
  const rowOfMatch = (match, _) => (match ? view.matchRow(match) : null);

  /**
   * @param {string | undefined} level
   * @returns {level is LogViewerLevel}
   */
  function isLevel(level) {
    return LOG_LEVELS.some((known) => known === level);
  }

  /**
   * @param {Date | number | string | undefined} time
   * @param {string} timeZone
   */
  function formatTime(time, timeZone) {
    const instant = time === undefined ? Number.NaN : new Date(time).getTime();
    if (Number.isNaN(instant)) return "";
    const parts = zonedParts(instant, timeZone);
    const clock = [parts.hour, parts.minute, parts.second]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");
    return `${clock}.${String(parts.millisecond).padStart(3, "0")}`;
  }

  /**
   * The names of two services often differ at the end, so a long one is cut
   * before its last characters.
   * @param {string} source
   * @returns {[start: string, end: string]}
   */
  function splitSource(source) {
    const letters = toGraphemes(source);
    if (letters.length <= SOURCE_WIDTH) return [source, ""];
    return [
      letters.slice(0, -SOURCE_END).join(""),
      letters.slice(-SOURCE_END).join(""),
    ];
  }

  async function goToEnd() {
    // The button goes away, so the focus moves to what it was for.
    ref?.focus({ preventScroll: true });
    moves++;
    await list?.scrollToIndex(rows.length - 1, { block: "end" });
  }
</script>

<div
  class:bx--log-viewer={true}
  class:bx--log-viewer--wrap={wrapText}
  class:bx--log-viewer--entries={hasTime || hasLevel || hasSource}
  {...rest}
  style:height
  style:--ccs-log-viewer-indent={indent}
  style:--ccs-log-viewer-source={SOURCE_WIDTH}
  style:--ccs-log-viewer-source-end={SOURCE_END}
>
  <VirtualList
    bind:this={list}
    bind:ref
    bind:atEnd
    class="bx--log-viewer__lines"
    role="log"
    aria-live="off"
    aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? labelText)}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    tabindex={0}
    items={rows}
    itemHeight={24}
    overscan={10}
    fill
    measured
    {followEnd}
    bind:following
    getKey={(row) => row.key}
    let:item={row}
  >
    {@const { item, first, last } = row}
    {@const parts = partsOf(row, searchText, currentRow)}
    {@const [sourceStart, sourceEnd] = splitSource(item.source ?? "")}
    <!-- The spaces between the columns are text, so copied lines have them. -->
    <div
      class:bx--log-viewer__row={true}
      class:bx--log-viewer__row--error={item.level === "error"}
      class:bx--log-viewer__row--warn={item.level === "warn"}
      class:bx--log-viewer__row--more={!first}
      class:bx--log-viewer__row--last={last}
      class:bx--log-viewer__row--match={item === currentMatch &&
        parts.some((part) => part.mark)}
    >
      {#if first}{#if hasTime}<span class:bx--log-viewer__time={true}
            >{formatTime(item.time, zone)}</span
          >{" "}{/if}{#if hasLevel}<span
            class:bx--log-viewer__level={true}
            style:--ccs-log-viewer-level={levelWidth}
            >{isLevel(item.level) ? levelText(item.level) : ""}</span
          >{" "}{/if}{#if hasSource}<span
            class:bx--log-viewer__source={true}
            dir="auto"
            title={sourceEnd ? item.source : undefined}
            use:titleWhenTruncated={{ enabled: !sourceEnd }}
            >{#if sourceEnd}<span class:bx--log-viewer__source-start={true}
                >{sourceStart}</span
              ><span>{sourceEnd}</span>{:else}{sourceStart}{/if}</span
          >{" "}{/if}{/if}<span
        use:titleWhenTruncated
        class:bx--log-viewer__text={true}
        dir="auto"
        >{#each parts as part (part.start)}{#if part.mark}<mark
              class:bx--log-viewer__mark={true}
              class:bx--log-viewer__mark--current={part.current}
              >{part.text}</mark
            >{:else}{part.text}{/if}{/each}</span
      >
    </div>
  </VirtualList>
  <!-- The rows cover a ring on the lines themselves. -->
  <span class:bx--log-viewer__focus={true}></span>
  {#if rows.length === 0}
    <p class:bx--log-viewer__empty={true}>
      <slot name="empty">{emptyText}</slot>
    </p>
  {/if}
  {#if newCount > 0}
    <Button
      class="bx--log-viewer__new"
      size="small"
      icon={ArrowDown}
      on:click={goToEnd}
    >
      {newItemsText(newCount)}
    </Button>
  {/if}
</div>
