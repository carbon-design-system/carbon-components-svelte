<script>
  /**
   * @restProps {div}
   * @slot {{ compact: boolean }} - ChatMessage and ChatDivider items. `compact` is `true` while the log is narrower than 480px, such as in a panel or on a phone, where plain messages use 14px text. Give a `Prose` in them the compact variant then.
   * @event {null} jump - The reader pressed the button that returns to the latest message.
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
   * Specify what stays in view while a message arrives. `"end"` follows the
   * end of the newest message. `"question"` is for an assistant with long
   * answers: the question you send goes to the top of the log and stays
   * there, and the answer grows below it.
   * @type {"end" | "question"}
   */
  export let follow = "end";

  /**
   * Specify the label of the button that returns to the latest message,
   * shown while the end of that message is out of view. Set to an empty
   * string to leave the button out.
   */
  export let jumpText = "Jump to latest";

  /**
   * Whether the end of the latest message is in view.
   * @bindable readonly
   */
  export let atLatest = true;

  /**
   * Obtain a reference to the scrolling log element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Scroll to the end of the latest message and follow it until the reader
   * scrolls up or sends a message.
   */
  export function scrollToLatest() {
    if (!ref) return;
    pinned = true;
    held = false;
    if (!shouldReduceMotion()) glide();
    update();
  }

  import { createEventDispatcher, onMount } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import { shouldReduceMotion } from "../motion/reduced-motion.js";
  import { toCssLength } from "../utils/css-length.js";
  import { debounce } from "../utils/debounce.js";
  import { getIconContext } from "../utils/icon-context.js";

  const { ArrowDown = BuiltinArrowDown } = getIconContext();
  const dispatch = createEventDispatcher();

  /** How close to the end, in pixels, still counts as reading the latest. */
  const NEAR_END = 48;
  /** The list's padding, and so the gap above the question. */
  const LIST_PADDING = 16;
  const GLIDE_MS = 400;
  /** @type {null | HTMLElement} */
  let list = null;
  /** Whether the log follows the end. */
  let pinned = true;
  /**
   * The question the log keeps at its top, with `follow="question"`.
   * @type {null | Element}
   */
  let question = null;
  /** Whether the question is still where the log put it. */
  let held = false;
  /** Where the log scrolls to, to have the question at its top. */
  let questionTop = 0;
  /** The space after the last message, so the question can be at the top. */
  let room = 0;
  let glideFrame = 0;
  let lastScrollTop = 0;
  let lastScrollHeight = 0;
  let lastClientHeight = 0;
  /** Whether the content overflows the log. */
  let scrollable = false;
  /** Whether messages are out of view past each edge. */
  let moreAbove = false;
  let moreBelow = false;
  /** Below this width, in pixels, plain messages use 14px text. */
  const COMPACT_WIDTH = 480;
  let compact = false;
  /** The width the scrollbar takes from the log, in pixels. */
  let scrollbar = 0;
  /** Pause after the last change of width before messages are measured. */
  const REMEASURE_DELAY_MS = 150;
  let lastWidth = 0;
  let measureFrame = 0;

  let followed = follow;
  $: if (follow !== followed) {
    followed = follow;
    update();
  }

  /** @param {Element} item */
  const isMine = (item) => item.matches(".bx--chat-message--me");

  function lastQuestion() {
    let item = list?.lastElementChild ?? null;
    while (item && !isMine(item)) item = item.previousElementSibling;
    return item;
  }

  /** Start at the end, or at a question that has no complete answer yet. */
  function settle() {
    const last = list?.lastElementChild;
    question = lastQuestion();
    held =
      follow === "question" &&
      !!question &&
      (question === last ||
        !!last?.matches("[aria-busy=true]") ||
        !!last?.querySelector(".bx--chat-message__bubble--typing"));
    pinned = !held;
  }

  /** Give the question the room to be at the top of the log. */
  function fit() {
    if (!ref || !list) return;
    let next = 0;
    // A message can be replaced once the server has it.
    if (question && !question.isConnected) question = lastQuestion();
    if (follow === "question" && question instanceof HTMLElement) {
      const half = ref.clientHeight / 2;
      const above = question.offsetTop - list.offsetTop;
      const height = question.offsetHeight;
      const isFirst =
        question === list.querySelector(":scope > .bx--chat-message--me");
      // A first question high in the log can stay there. Of a very long one
      // the end shows, so the answer has half of the log.
      questionTop =
        isFirst && above + height <= half
          ? 0
          : Math.floor(above - LIST_PADDING + Math.max(0, height - half));
      if (questionTop > 0) {
        next = Math.max(
          0,
          questionTop + ref.clientHeight - list.offsetHeight + 1,
        );
      }
    }
    if (next === room) return;
    room = next;
    list.style.marginBottom = room ? `${room}px` : "";
  }

  /** Keep the end or the question in place, and track overflow. */
  function update() {
    if (!ref) return;
    const lostHeight = lastClientHeight - ref.clientHeight;
    const showedEnd = atLatest;
    fit();
    if (held) {
      ref.scrollTop = questionTop;
      lastScrollTop = ref.scrollTop;
    } else if (pinned && !glideFrame) {
      ref.scrollTop = ref.scrollHeight;
      lastScrollTop = ref.scrollTop;
    }
    // Something opened below the log, such as the plan of a `ChatTask`.
    if (lostHeight > 0 && showedEnd && !pinned) {
      const end = ref.scrollHeight - room - ref.clientHeight;
      if (end > ref.scrollTop) {
        held = false;
        ref.scrollTop = end;
        lastScrollTop = ref.scrollTop;
      }
    }
    lastScrollHeight = ref.scrollHeight;
    lastClientHeight = ref.clientHeight;
    scrollable = lastScrollHeight > ref.clientHeight;
    scrollbar = ref.offsetWidth - ref.clientWidth;
    compact = ref.clientWidth > 0 && ref.clientWidth < COMPACT_WIDTH;
    trackEdges();
  }

  function trackEdges() {
    if (!ref) return;
    const below = ref.scrollHeight - room - ref.scrollTop - ref.clientHeight;
    atLatest = pinned || below <= NEAR_END;
    // Past the list's own padding there is something to see.
    moreAbove = ref.scrollTop > LIST_PADDING;
    moreBelow = !pinned && below > LIST_PADDING;
  }

  // The browser's own smooth scroll goes to where the end was when it
  // started, and a growing answer moves the end.
  function glide() {
    if (!ref) return;
    cancelAnimationFrame(glideFrame);
    const from = ref.scrollTop;
    const start = performance.now();
    /** @param {number} now */
    const step = (now) => {
      glideFrame = 0;
      if (!ref || !pinned) return;
      const left = 1 - Math.max(0, now - start) / GLIDE_MS;
      if (left <= 0) {
        update();
        return;
      }
      const end = ref.scrollHeight - ref.clientHeight;
      ref.scrollTop = end - (end - from) * left ** 3;
      lastScrollTop = ref.scrollTop;
      glideFrame = requestAnimationFrame(step);
    };
    glideFrame = requestAnimationFrame(step);
  }

  function jump() {
    scrollToLatest();
    dispatch("jump");
    // The button goes away. From the log, the arrow keys scroll.
    ref?.focus({ preventScroll: true });
  }

  // The browser skips plain messages out of view and keeps the height it last
  // drew, also when a new width wraps their text differently. Safari then
  // jumps when one comes into view, so draw them all once at the new width.
  const remeasure = debounce(() => {
    if (!ref || !list) return;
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
    if (reading && !pinned && !held) {
      ref.scrollTop += reading.getBoundingClientRect().top - before;
      lastScrollTop = ref.scrollTop;
    }
    update();
    cancelAnimationFrame(measureFrame);
    measureFrame = requestAnimationFrame(() => {
      measureFrame = requestAnimationFrame(() => {
        list?.style.removeProperty("--ccs-chat-message-visibility");
      });
    });
  }, REMEASURE_DELAY_MS);

  function handleResize() {
    update();
    const width = list?.clientWidth ?? 0;
    if (width === 0 || width === lastWidth) return;
    if (lastWidth > 0) remeasure();
    lastWidth = width;
  }

  // Only the reader scrolling up leaves the end. Content that grows before
  // the log's own scroll event arrives (a font or an image loading) moves
  // the end away without moving the scroll position, and must not unpin.
  // With `follow="question"`, only the button follows the end: a reader who
  // reads down to it would lose their line.
  function handleScroll() {
    if (!ref) return;
    // A log that gets taller can scroll less far, which isn't the reader.
    if (ref.clientHeight !== lastClientHeight) {
      update();
      return;
    }
    const { scrollTop } = ref;
    if (ref.scrollHeight - scrollTop - ref.clientHeight <= NEAR_END) {
      if (follow === "end") pinned = true;
    } else if (scrollTop < lastScrollTop) pinned = false;
    if (Math.abs(scrollTop - lastScrollTop) > 1) held = false;
    lastScrollTop = scrollTop;
    trackEdges();
  }

  /**
   * The items that were added after the ones already there, whether others
   * were added above them, and whether the log was empty.
   * @param {MutationRecord[]} records
   */
  function splitAdded(records) {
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
    return { newer, older: added.size > newer.length, all: !item };
  }

  onMount(() => {
    if (!ref) return;
    list = /** @type {null | HTMLElement} */ (ref.firstElementChild);
    settle();
    update();
    // New messages scroll into view only while the reader is at the end,
    // so reading back through the conversation is never interrupted. A
    // message the user just sent always comes into view.
    const observer = new MutationObserver((records) => {
      if (!ref) return;
      const { newer, older, all } = splitAdded(records);
      const mine = newer.filter(isMine);
      if (mine.length > 0) {
        // Several at once are a conversation that loads.
        if (all || mine.length > 1) settle();
        else {
          question = mine[0];
          held = follow === "question";
          pinned = !held;
        }
      }
      // Browsers don't keep the place of a reader who is at the very top,
      // and Safari never does. It's the last known place, since reading
      // `scrollTop` now can already include the browser's own correction.
      if (older && !pinned) {
        held = false;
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
    if (list) resizeObserver?.observe(list);
    return () => {
      observer.disconnect();
      resizeObserver?.disconnect();
      remeasure.cancel();
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(glideFrame);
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
  class:bx--chat-log--more-above={moreAbove}
  class:bx--chat-log--more-below={moreBelow}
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
  <div class:bx--chat-log__jump={true} aria-live="off">
    {#if jumpText && !atLatest}
      <span class:bx--chat-log__jump-button={true}>
        <Button
          kind="tertiary"
          size="field"
          icon={ArrowDown}
          iconDescription={jumpText}
          tooltipPosition="top"
          tooltipAlignment="end"
          on:click={jump}
        />
      </span>
    {/if}
  </div>
</div>
