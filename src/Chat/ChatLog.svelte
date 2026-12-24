<script>
  /**
   * @restProps {div}
   * @slot {{}} - ChatMessage and ChatDivider items.
   */

  /** Specify the accessible name of the conversation, such as "Conversation with Sam" */
  export let labelText = "";

  /**
   * Obtain a reference to the scrolling log element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { onMount } from "svelte";

  /** How close to the end, in pixels, still counts as reading the latest. */
  const NEAR_END = 48;
  let pinned = true;
  let lastScrollTop = 0;
  let lastScrollHeight = 0;
  /** Whether the content overflows the log. */
  let scrollable = false;

  /** Stay at the end while the reader is there, and track overflow. */
  function update() {
    if (!ref) return;
    if (pinned) {
      ref.scrollTop = ref.scrollHeight;
      lastScrollTop = ref.scrollTop;
    }
    lastScrollHeight = ref.scrollHeight;
    scrollable = lastScrollHeight > ref.clientHeight;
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
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resizeObserver?.observe(ref);
    if (ref.firstElementChild) resizeObserver?.observe(ref.firstElementChild);
    return () => {
      observer.disconnect();
      resizeObserver?.disconnect();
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
  {...$$restProps}
  on:scroll={handleScroll}
>
  <ol class:bx--chat-log__list={true}>
    <slot />
  </ol>
</div>
