<script>
  /**
   * @typedef {"error" | "warn" | "info" | "debug"} LogViewerLevel
   * @typedef {object} LogViewerItem
   * @property {string} text - What was logged. It can have several lines, such as an error with its stack trace
   * @property {Date | number | string} [time] - When it was logged. A string is read as `new Date()` reads it, so give it a time zone, such as `"2026-12-03T10:47:11.204Z"`
   * @property {LogViewerLevel | (string & {})} [level] - A level other than the four is shown without a word
   * @property {string} [source] - What logged it, such as a service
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

  /** Specify the text shown while there are no items */
  export let emptyText = "No lines";

  /**
   * Obtain a reference to the element that scrolls.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import Button from "../Button/Button.svelte";
  import VirtualList from "../VirtualList/VirtualList.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { toGraphemes } from "../utils/grapheme-count.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { isTimeZone, zonedParts } from "../utils/zoned-time.js";
  import { createLogRows, LOG_LEVELS } from "./log-rows.js";

  const { ArrowDown = BuiltinArrowDown } = getIconContext();

  /** Characters: "10:47:11.204", a source, and the gap after a column. */
  const TIME_WIDTH = 12;
  const SOURCE_WIDTH = 18;
  const SOURCE_END = 8;
  const GAP = 2;

  /** @type {(items: ReadonlyArray<Item>) => import("./log-rows.js").LogRow<Item>[]} */
  const toRows = createLogRows();

  /** @type {undefined | VirtualList<import("./log-rows.js").LogRow<Item>>} */
  let list;

  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));

  $: rows = toRows(items);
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
  $: if (atEnd) seen = items[items.length - 1];
  $: newCount = atEnd ? 0 : countAfter(items, seen);

  /**
   * @param {ReadonlyArray<Item>} all
   * @param {Item | undefined} item
   */
  function countAfter(all, item) {
    const index = item ? all.lastIndexOf(item) : -1;
    return all.length - 1 - index;
  }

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
    getKey={(row) => row.key}
    let:item={row}
  >
    {@const { item, first, last, text } = row}
    {@const [sourceStart, sourceEnd] = splitSource(item.source ?? "")}
    <!-- The spaces between the columns are text, so copied lines have them. -->
    <div
      class:bx--log-viewer__row={true}
      class:bx--log-viewer__row--error={item.level === "error"}
      class:bx--log-viewer__row--warn={item.level === "warn"}
      class:bx--log-viewer__row--more={!first}
      class:bx--log-viewer__row--last={last}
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
        dir="auto">{text}</span
      >
    </div>
  </VirtualList>
  <!-- The rows cover a ring on the lines themselves. -->
  <span class:bx--log-viewer__focus={true}></span>
  {#if items.length === 0}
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
