<script>
  /**
   * @restProps {div}
   * @slot {{ compact: boolean }} - ChatMessage and ChatDivider items. `compact` is `true` while the log is narrower than 480px, such as in a panel or on a phone, where plain messages use 14px text. Give a `Prose` in them the compact variant then.
   */

  /** Specify the accessible name of the conversation, such as "Conversation with Sam" */
  export let labelText = "";

  /**
   * Specify the width of the column of messages, centered in the log, while
   * the scrollbar stays at the log's edge. Numbers are treated as pixels;
   * strings accept any CSS length. Leave unset to fill the log.
   * @type {number | string | undefined}
   */
  export let maxWidth = undefined;

  /**
   * Obtain a reference to the scrolling log element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { onMount } from "svelte";
  import { toCssLength } from "../utils/css-length.js";
  import { debounce } from "../utils/debounce.js";

  /** How close to the end, in pixels, still counts as reading the latest. */
  const NEAR_END = 48;
  let pinned = true;
  let lastScrollTop = 0;
  let lastScrollHeight = 0;
  /** Whether the content overflows the log. */
  let scrollable = false;
  /** Below this width, in pixels, plain messages use 14px text. */
  const COMPACT_WIDTH = 480;
  let compact = false;
  /** The width the scrollbar takes from the log, in pixels. */
  let scrollbar = 0;
  /** Pause after the last change of width before messages are measured. */
  const REMEASURE_DELAY_MS = 150;
  let lastWidth = 0;
  let measureFrame = 0;

  /** Stay at the end while the reader is there, and track overflow. */
  function update() {
    if (!ref) return;
    if (pinned) {
      ref.scrollTop = ref.scrollHeight;
      lastScrollTop = ref.scrollTop;
    }
    lastScrollHeight = ref.scrollHeight;
    scrollable = lastScrollHeight > ref.clientHeight;
    scrollbar = ref.offsetWidth - ref.clientWidth;
    compact = ref.clientWidth > 0 && ref.clientWidth < COMPACT_WIDTH;
  }

  // The browser skips plain messages out of view and keeps the height it last
  // drew, also when a new width wraps their text differently. Safari then
  // jumps when one comes into view, so draw them all once at the new width.
  const remeasure = debounce(() => {
    const list = ref?.firstElementChild;
    if (!ref || !(list instanceof HTMLElement)) return;
    const { top } = ref.getBoundingClientRect();
    const reading = [...list.children].find(
      (item) => item.getBoundingClientRect().bottom > top,
    );
    const before = reading?.getBoundingClientRect().top ?? 0;
    // Twice, as WebKit gives a scrollbar in a message its room only when the
    // message is drawn again.
    for (const value of ["visible", "", "visible"]) {
      list.style.setProperty("--ccs-chat-message-visibility", value);
      reading?.getBoundingClientRect();
    }
    if (reading && !pinned) {
      ref.scrollTop += reading.getBoundingClientRect().top - before;
      lastScrollTop = ref.scrollTop;
    }
    update();
    cancelAnimationFrame(measureFrame);
    measureFrame = requestAnimationFrame(() => {
      measureFrame = requestAnimationFrame(() => {
        list.style.removeProperty("--ccs-chat-message-visibility");
      });
    });
  }, REMEASURE_DELAY_MS);

  function handleResize() {
    update();
    const width = ref?.firstElementChild?.clientWidth ?? 0;
    if (width === 0 || width === lastWidth) return;
    if (lastWidth > 0) remeasure();
    lastWidth = width;
  }

  // Only the reader scrolling up leaves the end. Content that grows before
  // the log's own scroll event arrives (a font or an image loading) moves
  // the end away without moving the scroll position, and must not unpin.
  function handleScroll() {
    if (!ref) return;
    const { scrollTop } = ref;
    if (ref.scrollHeight - scrollTop - ref.clientHeight <= NEAR_END)
      pinned = true;
    else if (scrollTop < lastScrollTop) pinned = false;
    lastScrollTop = scrollTop;
  }

  /**
   * The items that were added after the ones already there, and whether
   * others were added above them.
   * @param {MutationRecord[]} records
   */
  function splitAdded(records) {
    const list = ref?.firstElementChild;
    const added = new Set();
    for (const { target, addedNodes } of records) {
      if (target !== list) continue;
      for (const node of addedNodes) {
        if (node instanceof Element && node.parentNode === list) {
          added.add(node);
        }
      }
    }
    const newer = [];
    let item = list?.lastElementChild;
    while (item && added.has(item)) {
      newer.push(item);
      item = item.previousElementSibling;
    }
    return { newer, older: added.size > newer.length };
  }

  onMount(() => {
    if (!ref) return;
    update();
    // New messages scroll into view only while the reader is at the end,
    // so reading back through the conversation is never interrupted. A
    // message the user just sent always comes into view.
    const observer = new MutationObserver((records) => {
      if (!ref) return;
      const { newer, older } = splitAdded(records);
      if (newer.some((item) => item.matches(".bx--chat-message--me"))) {
        pinned = true;
      }
      // Browsers don't keep the place of a reader who is at the very top,
      // and Safari never does. It's the last known place, since reading
      // `scrollTop` now can already include the browser's own correction.
      if (older && !pinned) {
        ref.scrollTop = lastScrollTop + ref.scrollHeight - lastScrollHeight;
        lastScrollTop = ref.scrollTop;
      }
      update();
    });
    observer.observe(ref, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    // Content also grows without a DOM change, such as when a web font
    // loads and text wraps, or an image loads. The log can shrink too,
    // such as when the composer grows. Either way, stay at the end.
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(handleResize);
    resizeObserver?.observe(ref);
    if (ref.firstElementChild) resizeObserver?.observe(ref.firstElementChild);
    return () => {
      observer.disconnect();
      resizeObserver?.disconnect();
      remeasure.cancel();
      cancelAnimationFrame(measureFrame);
    };
  });
</script>

<!-- The log wraps a real list, so screen readers keep list navigation;
     `role="log"` already announces additions politely. It takes focus so
     keyboard users can scroll it. -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  bind:this={ref}
  role="log"
  aria-label={labelText || undefined}
  tabindex="0"
  class:bx--chat-log={true}
  class:bx--chat-log--scrollable={scrollable}
  class:bx--chat-log--compact={compact}
  class:bx--chat-log--column={maxWidth !== undefined}
  style:--ccs-chat-log-max-width={toCssLength(maxWidth)}
  style:--ccs-chat-log-scrollbar={maxWidth === undefined
    ? undefined
    : `${scrollbar}px`}
  {...$$restProps}
  on:scroll={handleScroll}
>
  <ol class:bx--chat-log__list={true}>
    <slot {compact} />
  </ol>
</div>
