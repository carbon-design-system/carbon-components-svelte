<script>
  /**
   * @typedef {"error" | "warn" | "info" | "debug"} LogViewerLevel
   * @typedef {object} LogViewerItem
   * @property {string} text - What was logged. It can have several lines, such as an error with its stack trace. The color codes that a program writes for a terminal are shown as colors
   * @property {Date | number | string} [time] - When it was logged. A string is read as `new Date()` reads it, so give it a time zone, such as `"2026-12-03T10:47:11.204Z"`
   * @property {LogViewerLevel | (string & {})} [level] - A level other than the four is shown without a word
   * @property {string} [source] - What logged it, such as a service
   * @property {string | number} [id] - Identifies the item, so it can be marked. Its number, or else its time, is then a button
   * @property {number} [number] - The number of its line, shown first. It stays the same when older items are dropped
   * @typedef {{ error: number; warn: number; info: number; debug: number }} LogViewerLevelCounts
   * @typedef {{ from: string | number; to: string | number }} LogViewerSelection
   */

  /**
   * @template {LogViewerItem} [Item=LogViewerItem]
   */

  /**
   * @restProps {div}
   * @slot {{ item: Item }} details - More about an item. While it is the only one marked, it is open, with this below it
   * @slot {{}} empty
   * @event {{ selection: LogViewerSelection | null }} select - Dispatched before the reader marks items or takes the mark away. Cancel it to leave `selection` as it is.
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

  /** @type {(count: number, locale?: string) => string} */
  const defaultNewItemsText = (count, locale) =>
    `${count.toLocaleString(locale)} new`;

  /**
   * Specify the text of the button that goes to the newest line. It shows
   * once items arrive while the reader is further up.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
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
   * Set to `true` to show equal items after each other as one row, with their
   * number before the text. Equal ones have the same `text`, `level` and
   * `source`, and show after each other. The number is a button that shows
   * each of them. They all count in `levelCounts`, `selectedItems` and
   * `getText`.
   */
  export let collapseRepeats = false;

  /** @type {(count: number, lastTime: string | undefined, locale?: string) => string} */
  const defaultRepeatsText = (count, lastTime, locale) =>
    `${count.toLocaleString(locale)} times${lastTime ? `, last at ${lastTime}` : ""}`;

  /**
   * Specify the tooltip and accessible name of the number of equal items.
   * `lastTime` is the time of the last one as the log writes it, if it has one.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, lastTime: string | undefined, locale?: string) => string}
   */
  export let repeatsText = defaultRepeatsText;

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
   * show, oldest first. Equal items in one row are one match, the first of
   * them. Writes to this prop are overwritten.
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
   * The `id` of the first and the last item that are marked, in either order,
   * or the same `id` twice for one item. Set it to go there, such as from the
   * address of the page. Only the reader and the page change it: it stays
   * when an item isn't in `items`, yet or any more.
   * @type {LogViewerSelection | null}
   * @bindable writable
   */
  export let selection = null;

  /**
   * The items of `selection` that show, oldest first. Writes to this prop are
   * overwritten.
   * @type {ReadonlyArray<Item>}
   * @bindable readonly
   */
  export let selectedItems = [];

  /** @type {(number: number) => string} */
  const defaultLineDescription = (number) => `Line ${number}`;

  /**
   * Specify what screen readers say for the `number` of an item.
   * @type {(number: number) => string}
   */
  export let lineDescription = defaultLineDescription;

  /** @type {(count: number, locale?: string) => string} */
  const defaultCopiedText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "entry" : "entries"} copied`;

  /**
   * Specify what screen readers say when the marked items are copied.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let copiedText = defaultCopiedText;

  /** Specify the name of the button that closes the `details` */
  export let closeText = "Close";

  /**
   * Specify the locale of the date in the `details`, such as `"de"`.
   * English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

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

  /**
   * Get the text of the marked items that show, or of all that show without a
   * `selection`. With `columns`, each starts with its full time, its level and
   * its source.
   * @type {(options?: { columns?: boolean }) => string}
   * @example
   * ```svelte
   * <LogViewer bind:this={log} {items} />
   * <Button on:click={() => copy(log.getText({ columns: true }))}>Copy</Button>
   * ```
   */
  export function getText(options = {}) {
    const list = selection ? selectedItems : view.shown();
    return list
      .map((item) =>
        (options.columns
          ? [
              formatIso(item.time, zone),
              isLevel(item.level) ? levelText(item.level) : "",
              item.source,
              textOf(item),
            ]
          : [textOf(item)]
        )
          .filter(Boolean)
          .join(" "),
      )
      .join("\n");
  }

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import VirtualList from "../VirtualList/VirtualList.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { findAllText } from "../utils/find-text.js";
  import { focusQuietly } from "../utils/focus.js";
  import { toGraphemes } from "../utils/grapheme-count.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { VIRTUAL_INDEX_ATTRIBUTE } from "../utils/height-measurer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isEditableTarget } from "../utils/is-editable-target.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { isTimeZone } from "../utils/zoned-time.js";
  import LogViewerDetails from "./LogViewerDetails.svelte";
  import LogViewerEntry from "./LogViewerEntry.svelte";
  import LogViewerRepeats from "./LogViewerRepeats.svelte";
  import { readAnsi, styleParts } from "./ansi.js";
  import { createLogRange, sameSelection } from "./log-range.js";
  import { formatClock, formatIso } from "./log-time.js";
  import { createLogView, LOG_LEVELS, splitMarks } from "./log-view.js";

  const localeContext = getLocaleContext();

  const { ArrowDown = BuiltinArrowDown } = getIconContext();

  const ENTRY = ".bx--log-viewer__entry";
  const REPEATS = ".bx--log-viewer__repeats";
  const BUTTONS = `${ENTRY}, ${REPEATS}`;

  /** Characters: "10:47:11.204", a source, and the gap after a column. */
  const TIME_WIDTH = 12;
  const SOURCE_WIDTH = 18;
  const SOURCE_END = 8;
  const GAP = 2;

  /** How far Page Up and Page Down go. */
  const PAGE = 10;

  /** Below this width, in pixels, the text wraps below the columns. */
  const NARROW = 672;

  /** The button with the number of new lines covers this much of the end. */
  const BUTTON_SPACE = 64;

  /** How many characters of a match are announced, and how many before it. */
  const SPOKEN = 200;
  const SPOKEN_BEFORE = 60;

  /** @type {import("./log-view.js").LogView<Item>} */
  const view = createLogView();
  const range = createLogRange();
  const announcer = createAnnouncerChannel(() => ref);
  const dispatch = createEventDispatcher();
  const detailsId = useId("log-viewer-details");

  /** @type {null | HTMLDivElement} */
  let rootRef = null;

  /** @type {undefined | VirtualList<import("./log-view.js").LogRow<Item>>} */
  let list;
  /** @type {import("./log-view.js").LogRow<Item>[]} */
  let rows = [];
  /** @type {import("./log-view.js").LogViewState<Item>["repeats"]} */
  let repeats = new Map();
  /** Counts the rows of equal items that were opened or closed. */
  let toggles = 0;
  /**
   * The row whose number the reader pressed, and where it is.
   * @type {ReturnType<typeof readPlace>}
   */
  let toggledPlace = null;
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
  let prevCollapse = collapseRepeats;
  /** Only the last of several moves places the log. */
  let moves = 0;

  /**
   * The selection that shows, to tell one the page sets from it.
   * @type {LogViewerSelection | null}
   */
  let placedSelection = null;
  /** Whether the log still has to go to a selection the page set. */
  let awaited = false;
  /**
   * The item pressed first, which a press with Shift marks from.
   * @type {string | number | undefined}
   */
  let anchor;
  /**
   * The item whose button is in the tab order.
   * @type {Item | null}
   */
  let tabItem = null;
  /**
   * The item the focus is on its way to.
   * @type {Item | null}
   */
  let focusing = null;
  /**
   * What has the focus in a line, which the list may take out of the page.
   * @type {Element | null}
   */
  let held = null;
  let frame = 0;

  onMount(() => {
    if (currentMatch) move(null, currentMatch);
    if (awaited && selectedItems.length > 0) goToSelected();
    syncTabItem();
    const scroller = ref;
    const handleScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncTabItem);
    };
    scroller?.addEventListener("scroll", handleScroll, { passive: true });
    const disconnect = announcer.connect();
    return () => {
      cancelAnimationFrame(frame);
      scroller?.removeEventListener("scroll", handleScroll);
      disconnect();
    };
  });

  $: update(
    items,
    filter,
    minLevel,
    searchText,
    matchesOnly,
    collapseRepeats,
    toggles,
  );
  $: if (currentMatch !== placedMatch) goTo(currentMatch);
  $: placeSelection(rows, selection);
  $: marked = new Set(selectedItems);
  $: markedStart = leadOf(repeats, selectedItems[0]);
  $: markedEnd = leadOf(repeats, selectedItems[selectedItems.length - 1]);
  $: openItem =
    $$slots.details && selection && selection.from === selection.to
      ? (selectedItems[0] ?? null)
      : null;

  /**
   * @param {ReadonlyArray<Item>} items
   * @param {((item: Item) => boolean) | undefined} filter
   * @param {LogViewerLevel | undefined} minLevel
   * @param {string} searchText
   * @param {boolean} matchesOnly
   * @param {boolean} collapse
   * @param {number} _toggles
   */
  function update(
    items,
    filter,
    minLevel,
    searchText,
    matchesOnly,
    collapse,
    _toggles,
  ) {
    const options = { filter, minLevel, searchText, matchesOnly, collapse };
    let state = view.update(items, options);
    // The page can go to a match that is in a row of several.
    if (
      currentMatch !== placedMatch &&
      revealMatch(currentMatch, state.matches)
    ) {
      state = { ...view.update(items, options), replaced: state.replaced };
    }
    const searched = searchText !== prevSearchText;
    const filtered =
      state.refiltered ||
      minLevel !== prevMinLevel ||
      matchesOnly !== prevMatchesOnly ||
      collapse !== prevCollapse ||
      (searched && matchesOnly);
    prevSearchText = searchText;
    prevMinLevel = minLevel;
    prevMatchesOnly = matchesOnly;
    prevCollapse = collapse;

    // The lines in the page are still the ones from before.
    const place = searched || filtered ? readPlace() : null;
    if (state.replaced) range.reset();
    rows = state.rows;
    repeats = state.repeats;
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
    const hold =
      toggledPlace ?? (filtered && !(followEnd && following) ? place : null);
    toggledPlace = null;
    if (hold || (moved && match)) move(hold, moved ? match : null);
  }

  const refresh = () =>
    update(
      items,
      filter,
      minLevel,
      searchText,
      matchesOnly,
      collapseRepeats,
      toggles,
    );

  /**
   * Whether a closed row has to open to show `match`.
   * @param {Item | null} match
   * @param {ReadonlyArray<Item>} matches
   */
  function revealMatch(match, matches) {
    const lead = match && view.lead(match);
    return (
      !!lead && matches.includes(lead) && view.reveal(items.indexOf(match))
    );
  }

  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: zone = isTimeZone(timeZone) ? timeZone : "UTC";

  $: numberWidth = items.reduce(
    (width, { number }) =>
      number === undefined ? width : Math.max(width, String(number).length),
    0,
  );
  $: hasTime = items.some((item) => item.time !== undefined);
  $: hasLevel = items.some((item) => isLevel(item.level));
  $: hasSource = items.some((item) => item.source);
  $: levelWidth = Math.max(
    ...LOG_LEVELS.map((level) => levelText(level).length),
  );
  $: indent =
    (numberWidth ? numberWidth + GAP : 0) +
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
   * current match, or else the first one marked, or else the one at the top.
   */
  function readPlace() {
    if (!ref || rows.length === 0) return null;
    const box = ref.getBoundingClientRect();
    /** @type {{ item: Item; key: number; offset: number } | null} */
    let first = null;
    /** @type {{ item: Item; key: number; offset: number } | null} */
    let firstMarked = null;
    for (const node of ref.querySelectorAll(`[${VIRTUAL_INDEX_ATTRIBUTE}]`)) {
      const row = rows[Number(node.getAttribute(VIRTUAL_INDEX_ATTRIBUTE))];
      const { top, bottom } = node.getBoundingClientRect();
      if (!row || bottom <= box.top + 1) continue;
      if (top >= box.bottom) break;
      const offset = Math.round(top - box.top);
      const place = { item: row.item, key: row.key, offset };
      if (row.item === placedMatch) return place;
      if (marked.has(row.item)) firstMarked ??= place;
      first ??= place;
    }
    return firstMarked ?? first;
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
      : Math.round(ref.clientHeight / 3) - mark.inLine;
    await list.scrollToIndex(index, { block: "start", offset });
    if (id === moves) following = false;
  }

  const nextFrame = () => new Promise(requestAnimationFrame);

  /**
   * @param {import("./log-view.js").LogRow<Item>[]} _ What `view` shows
   * @param {LogViewerSelection | null} selection
   */
  function placeSelection(_, selection) {
    if (!sameSelection(selection, placedSelection)) {
      placedSelection = selection;
      anchor = selection?.from;
      awaited = selection !== null;
    }
    const found = range.find(items, selection);
    if (awaited && found && view.reveal(...found)) refresh();
    const next = found ? view.shown(...found) : [];
    if (
      next.length !== selectedItems.length ||
      next.some((item, i) => item !== selectedItems[i])
    ) {
      selectedItems = next;
    }
    if (awaited && next.length > 0 && ref) goToSelected();
    if (ref) tick().then(syncTabItem);
  }

  /**
   * The item whose row stands for `item`.
   * @param {import("./log-view.js").LogViewState<Item>["repeats"]} all
   * @param {Item | undefined} item
   */
  const leadOf = (all, item) => (all.size > 0 && item ? view.lead(item) : item);

  /**
   * The `id` of the newest item that the row of `item` stands for.
   * @param {Item} item
   */
  function lastIdOf(item) {
    const repeat = repeats.get(item);
    return (repeat && !repeat.open ? repeat.last.id : undefined) ?? item.id;
  }

  /**
   * Show each of the equal items, or one row for all of them.
   * @param {Item} item
   * @param {HTMLElement} button
   */
  function toggleRepeats(item, button) {
    const row = rows[rowOf(item)];
    if (!row || !ref) return;
    const line = button.closest(`[${VIRTUAL_INDEX_ATTRIBUTE}]`);
    const top = line?.getBoundingClientRect().top ?? 0;
    const offset = Math.round(top - ref.getBoundingClientRect().top);
    toggledPlace = { item, key: row.key, offset };
    view.toggle(item);
    toggles++;
  }

  /** @param {Item} item */
  const rowOf = (item) => rows.findIndex((row) => row.item === item);

  /** @param {number} index */
  const nodeAt = (index) =>
    ref?.querySelector(`[${VIRTUAL_INDEX_ATTRIBUTE}="${index}"]`) ?? null;

  /**
   * @param {Item} item
   * @param {string} [kind] The button to take if it has both
   */
  const buttonOf = (item, kind = ENTRY) => {
    const node = nodeAt(rowOf(item));
    const button = node?.querySelector(kind) ?? node?.querySelector(BUTTONS);
    return button instanceof HTMLElement ? button : null;
  };

  /** @param {EventTarget | null} target */
  function rowAt(target) {
    if (!(target instanceof Element)) return null;
    if (target.closest(".bx--log-viewer__details")) return null;
    const node = target.closest(`[${VIRTUAL_INDEX_ATTRIBUTE}]`);
    return rows[Number(node?.getAttribute(VIRTUAL_INDEX_ATTRIBUTE) ?? -1)];
  }

  /**
   * Go to what the page marked, once it is in the log.
   */
  async function goToSelected() {
    awaited = false;
    following = false;
    const id = ++moves;
    await tick();
    const item = selectedItems[0];
    if (id !== moves || !list || !ref || !item) return;
    const box = ref.getBoundingClientRect();
    const line = nodeAt(rowOf(item))?.getBoundingClientRect();
    const inView =
      line && line.top >= box.top && line.bottom <= box.bottom - BUTTON_SPACE;
    await placeEntry(
      item,
      inView ? line.top - box.top : Math.round(ref.clientHeight / 3),
    );
  }

  /**
   * Put the first line of an item `offset` below the top, or less, so that
   * what is open below it shows too.
   * @param {Item} item
   * @param {number} offset
   */
  async function placeEntry(item, offset) {
    const id = moves;
    const index = rowOf(item);
    await list?.scrollToIndex(index, { block: "start", offset });
    if (id !== moves) return;
    following = false;
    const top = nodeAt(index)?.getBoundingClientRect().top;
    const details = ref?.querySelector(".bx--log-viewer__details");
    if (!ref || !details || top === undefined || item !== openItem) return;
    const height = details.getBoundingClientRect().bottom - top;
    const room = Math.max(0, Math.floor(ref.clientHeight - height));
    if (room >= offset) return;
    await list?.scrollToIndex(index, { block: "start", offset: room });
    if (id === moves) following = false;
  }

  /** @param {LogViewerSelection | null} next */
  function select(next) {
    if (!dispatch("select", { selection: next }, { cancelable: true })) {
      return false;
    }
    moves++;
    if (next) following = false;
    awaited = false;
    placedSelection = next;
    selection = next;
    return true;
  }

  /**
   * @param {Item} item
   * @param {boolean} extend Whether to mark from the item pressed first
   */
  async function press(item, extend) {
    const { id } = item;
    if (id === undefined) return;
    if (!extend || !selection) {
      const isMarked = marked.has(item);
      if (!select(isMarked ? null : { from: id, to: id })) return;
      anchor = isMarked ? undefined : id;
      if (isMarked) return;
    } else {
      let start = items.findIndex((other) => other.id === anchor);
      if (start === -1) {
        anchor = selectedItems[0]?.id ?? id;
        start = items.findIndex((other) => other.id === anchor);
      }
      // A closed row of equal items is marked as a whole.
      const first = view.lead(items[start]) ?? item;
      const next =
        start <= items.indexOf(item)
          ? { from: first.id ?? id, to: lastIdOf(item) ?? id }
          : { from: id, to: lastIdOf(first) ?? id };
      if (!select(next)) return;
    }
    await tick();
    const line = nodeAt(rowOf(item));
    if (item !== openItem || !ref || !line) return;
    placeEntry(
      item,
      line.getBoundingClientRect().top - ref.getBoundingClientRect().top,
    );
  }

  /** Take the mark away, and keep the focus at the item. */
  async function clear() {
    const item = selectedItems[0];
    const inDetails = held?.closest(".bx--log-viewer__details");
    if (!select(null)) return;
    anchor = undefined;
    if (!inDetails) return;
    held = null;
    await tick();
    const button = item && buttonOf(item);
    if (button) focusQuietly(button, { preventScroll: true });
    else ref?.focus({ preventScroll: true });
  }

  /**
   * The item whose button Tab goes to: the marked one, or else the first one,
   * of those in view.
   */
  function syncTabItem() {
    keepFocus();
    if (!ref || focusing) return;
    if (held?.matches(BUTTONS)) return;
    const box = ref.getBoundingClientRect();
    /** @type {Item | null} */
    let first = null;
    for (const button of ref.querySelectorAll(BUTTONS)) {
      const { top, bottom } = button.getBoundingClientRect();
      if (top < box.top - 1) continue;
      if (bottom > box.bottom + 1) break;
      const item = rowAt(button)?.item;
      if (!item) continue;
      first ??= item;
      if (marked.has(item)) {
        first = item;
        break;
      }
    }
    tabItem = first;
  }

  /**
   * The list took what had the focus out of the page: the log gets it, or the
   * button of the entry whose details had it.
   */
  async function keepFocus() {
    if (!held || held.isConnected) return;
    const inDetails = held.closest(".bx--log-viewer__details");
    held = null;
    if (inDetails) {
      // The list draws the entry at its new place two updates later.
      await tick();
      await tick();
    }
    if (focusing || document.activeElement !== document.body) return;
    const button = inDetails && openItem && buttonOf(openItem);
    if (button) focusQuietly(button, { preventScroll: true });
    else ref?.focus({ preventScroll: true });
  }

  /** @param {FocusEvent} event */
  function handleFocusin({ target }) {
    held = target instanceof Element && target !== ref ? target : null;
    const row = rowAt(target);
    if (row && held?.matches(BUTTONS)) tabItem = row.item;
  }

  async function handleFocusout() {
    const left = held;
    // A node that is taken out can still be in the page here.
    await tick();
    if (left !== held || !left) return;
    if (!left.isConnected) keepFocus();
    else if (!left.contains(document.activeElement)) held = null;
  }

  /**
   * @param {Item} item
   * @param {string} kind
   */
  async function focusItem(item, kind) {
    const id = ++moves;
    focusing = item;
    following = false;
    const index = rowOf(item);
    // The button to the newest line covers the last few.
    await list?.scrollToIndex(index + 3);
    if (id === moves) await list?.scrollToIndex(index);
    if (id !== moves) return;
    following = false;
    focusing = null;
    tabItem = item;
    buttonOf(item, kind)?.focus({ preventScroll: true });
  }

  /** @type {Record<string, number>} */
  const STEPS = {
    ArrowDown: 1,
    ArrowUp: -1,
    PageDown: PAGE,
    PageUp: -PAGE,
    End: Number.POSITIVE_INFINITY,
    Home: Number.NEGATIVE_INFINITY,
  };

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.defaultPrevented || hasModifierKey(event)) return;
    if (event.key === "Escape") {
      if (isImeComposition(event) || selectedItems.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      clear();
      return;
    }
    const { target } = event;
    if (!(target instanceof Element) || !target.matches(BUTTONS)) return;
    const item = rowAt(target)?.item;
    if (!item) return;
    const kind = target.matches(REPEATS) ? REPEATS : ENTRY;
    if (event.key === "Enter" || event.key === " ") {
      if (kind === REPEATS) return;
      event.preventDefault();
      if (!event.repeat) press(item, event.shiftKey);
    } else if (event.key in STEPS) {
      event.preventDefault();
      const by = STEPS[event.key];
      const next = view.stepShown(
        focusing ?? item,
        by,
        (other) => isButton(other) || repeats.has(other),
      );
      if (next !== item) focusItem(next, kind);
    }
  }

  /**
   * The item a pointer is on: on its button, or anywhere on its first line
   * where the text wraps below the columns, such as on a phone.
   * @param {EventTarget | null} target
   */
  function pointedItem(target) {
    const row = rowAt(target);
    if (!row?.first || !isButton(row.item)) return null;
    if (!(target instanceof Element) || target.closest(REPEATS)) return null;
    const onButton = target.closest(ENTRY);
    return onButton || (rootRef?.clientWidth ?? NARROW) < NARROW
      ? row.item
      : null;
  }

  /** @param {MouseEvent} event */
  function handleMousedown(event) {
    if (!event.shiftKey) return;
    const item = pointedItem(event.target);
    if (!item) return;
    // The browser would select the text up to here, and keep what was
    // selected, which a copy would then take.
    event.preventDefault();
    document.getSelection()?.removeAllRanges();
    buttonOf(item)?.focus({ preventScroll: true });
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    const { target } = event;
    const button = target instanceof Element ? target.closest(REPEATS) : null;
    const repeated = rowAt(button)?.item;
    if (button instanceof HTMLElement && repeated) {
      toggleRepeats(repeated, button);
      return;
    }
    const item = pointedItem(event.target);
    if (!item) return;
    if (!event.shiftKey && hasTextSelected()) return;
    buttonOf(item)?.focus({ preventScroll: true });
    press(item, event.shiftKey);
  }

  /** Whether some text of the log is selected. */
  function hasTextSelected() {
    const text = document.getSelection();
    return !!text && !text.isCollapsed && !!ref?.contains(text.anchorNode);
  }

  /** @param {ClipboardEvent} event */
  function handleCopy(event) {
    const { target, clipboardData } = event;
    if (
      !clipboardData ||
      event.defaultPrevented ||
      selectedItems.length === 0 ||
      isEditableTarget(target) ||
      (target instanceof Element &&
        target.closest(".bx--log-viewer__details")) ||
      document.getSelection()?.isCollapsed === false
    ) {
      return;
    }
    event.preventDefault();
    clipboardData.setData("text/plain", getText());
    announcer.announce(copiedText(selectedItems.length, effectiveLocale));
  }

  /**
   * Whether an item has a button to mark it.
   * @param {Item} item
   */
  const isButton = (item) =>
    item.id !== undefined &&
    (item.number !== undefined || formatClock(item.time, zone) !== "");

  /**
   * What screen readers say for an item.
   * @param {Item} item
   * @param {string} zone
   * @param {(number: number) => string} lineDescription
   * @param {(level: LogViewerLevel) => string} levelText
   */
  const nameOf = (item, zone, lineDescription, levelText) =>
    [
      item.number === undefined ? "" : lineDescription(item.number),
      formatClock(item.time, zone),
      isLevel(item.level) ? levelText(item.level) : "",
    ]
      .filter(Boolean)
      .join(", ");

  /** @param {Item | null} match */
  function goTo(match) {
    if (revealMatch(match, matches)) refresh();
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

  /** @param {Item} item */
  const textOf = (item) => readAnsi(String(item.text ?? "")).text;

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
    const parts = splitMarks(row.text, searchText).map((part) => {
      const current = part.mark && first;
      if (current) first = false;
      return { ...part, current };
    });
    return styleParts(parts, row.runs);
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
  bind:this={rootRef}
  class:bx--log-viewer={true}
  class:bx--log-viewer--wrap={wrapText}
  class:bx--log-viewer--entries={hasTime ||
    hasLevel ||
    hasSource ||
    numberWidth > 0}
  class:bx--log-viewer--timed={hasTime}
  {...rest}
  style:height
  style:--ccs-log-viewer-indent={indent}
  style:--ccs-log-viewer-number={numberWidth ? numberWidth + GAP : 0}
  style:--ccs-log-viewer-source={SOURCE_WIDTH}
  style:--ccs-log-viewer-source-end={SOURCE_END}
  on:click={handleClick}
  on:mousedown={handleMousedown}
  on:keydown={handleKeydown}
  on:focusin={handleFocusin}
  on:focusout={handleFocusout}
  on:copy={handleCopy}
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
    {@const time = first ? formatClock(item.time, zone) : ""}
    {@const isMarked = marked.has(item) || item === markedStart}
    {@const repeat = first ? repeats.get(item) : undefined}
    <!-- The spaces between the columns are text, so copied lines have them. -->
    <div
      class:bx--log-viewer__row={true}
      class:bx--log-viewer__row--error={item.level === "error"}
      class:bx--log-viewer__row--warn={item.level === "warn"}
      class:bx--log-viewer__row--more={!first}
      class:bx--log-viewer__row--last={last}
      class:bx--log-viewer__row--match={item === currentMatch &&
        parts.some((part) => part.mark)}
      class:bx--log-viewer__row--marked={isMarked}
      class:bx--log-viewer__row--marked-end={isMarked &&
        last &&
        item === markedEnd}
    >
      {#if first}{#if numberWidth > 0 || hasTime}<LogViewerEntry
            pressable={item.id !== undefined &&
              (item.number !== undefined || time !== "")}
            label={nameOf(item, zone, lineDescription, levelText)}
            number={item.number}
            {time}
            hasNumber={numberWidth > 0}
            {hasTime}
            tabbable={item === tabItem}
            pressed={$$slots.details ? undefined : isMarked}
            expanded={$$slots.details ? item === openItem : undefined}
            controls={item === openItem ? detailsId : undefined}
          />{/if}{#if hasLevel}<span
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
        >{#if repeat}<LogViewerRepeats
            count={repeat.count.toLocaleString(effectiveLocale)}
            open={repeat.open}
            label={repeatsText(
              repeat.count,
              formatClock(repeat.last.time, zone) || undefined,
              effectiveLocale,
            )}
            tabbable={item === tabItem}
          />{/if}{#each parts as part (part.start)}{#if part.mark}<mark
              class:bx--log-viewer__mark={true}
              class:bx--log-viewer__mark--current={part.current}
              >{part.text}</mark
            >{:else if part.color || part.bold || part.dim}<span
              class:bx--log-viewer__bold={part.bold}
              class:bx--log-viewer__dim={part.dim || part.color === "gray"}
              class:bx--log-viewer__red={part.color === "red"}
              class:bx--log-viewer__green={part.color === "green"}
              class:bx--log-viewer__yellow={part.color === "yellow"}
              class:bx--log-viewer__blue={part.color === "blue"}
              class:bx--log-viewer__purple={part.color === "purple"}
              class:bx--log-viewer__cyan={part.color === "cyan"}
              >{part.text}</span
            >{:else}{part.text}{/if}{/each}</span
      >
    </div>
    {#if last && item === openItem}
      <LogViewerDetails
        id={detailsId}
        label={nameOf(item, zone, lineDescription, levelText)}
        title={item.number === undefined ? "" : lineDescription(item.number)}
        time={item.time}
        timeZone={zone}
        locale={effectiveLocale}
        {closeText}
        on:close={clear}
      >
        <slot name="details" {item} />
      </LogViewerDetails>
    {/if}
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
      {newItemsText(newCount, effectiveLocale)}
    </Button>
  {/if}
</div>
