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
  /** Whether the content overflows the log. */
  let scrollable = false;

  /** Stay at the end while the reader is there, and track overflow. */
  function update() {
    if (!ref) return;
    if (pinned) {
      ref.scrollTop = ref.scrollHeight;
      lastScrollTop = ref.scrollTop;
    }
    scrollable = ref.scrollHeight > ref.clientHeight;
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

  /** @param {MutationRecord[]} records */
  function sentByMe(records) {
    return records.some((record) =>
      [...record.addedNodes].some(
        (node) =>
          node instanceof Element &&
          node.classList.contains("bx--chat-message--me"),
      ),
    );
  }

  onMount(() => {
    if (!ref) return;
    update();
    // New messages scroll into view only while the reader is at the end,
    // so reading back through the conversation is never interrupted. A
    // message the user just sent always comes into view.
    const observer = new MutationObserver((records) => {
      if (!ref) return;
      if (sentByMe(records)) pinned = true;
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
