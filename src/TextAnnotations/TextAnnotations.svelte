<script>
  /**
   * @template {TextAnnotation} [Annotation=TextAnnotation]
   */

  /**
   * @typedef {object} TextAnnotation
   * @property {string | number} id
   * @property {{ start: number; end: number }} range - Where the words stand in the text, with white space as one character.
   * @property {string} quote - The words as they were when the comment was written.
   * @property {string} [prefix] - What stood before them. It tells them from the same words elsewhere.
   * @property {string} [suffix] - What stood after them.
   * @property {any} [done] - Set it once the comment is dealt with, such as to the `done` of its `CommentThread`. The words lose their mark.
   * @typedef {object} TextAnnotationChange
   * @property {string | number} id
   * @property {{ start: number; end: number }} range
   * @property {string} [prefix] - Unset for words that are gone.
   * @property {string} [suffix] - Unset for words that are gone.
   */

  /**
   * @restProps {div}
   * @event {{ changes: TextAnnotationChange[] }} reanchor - Fires when words stand elsewhere than their annotation says. Store the changes with the annotations, so that the words are found after the next change too. The `quote` stays as it is.
   * @slot {{}} - The text.
   * @slot {{ annotation: Annotation; active: boolean; status: "found" | "changed" | "gone" }} thread - The comments on the words, such as a `CommentThread` with `hideReply={!active}`.
   */

  /**
   * Specify the annotations, in any order. They show in the order of the
   * text.
   * @type {ReadonlyArray<Annotation>}
   */
  export let annotations = [];

  /**
   * The `id` of the annotation that is active. Set it to go to one: the text
   * and the list scroll to it.
   * @type {Annotation["id"] | null | undefined}
   * @bindable writable
   */
  export let activeId = null;

  /**
   * Set to `true` to show the list in a narrow container, where it is folded
   * to a bar below the text. In a wide one it always shows.
   * @bindable writable
   */
  export let open = false;

  /** Specify the accessible name of the text */
  export let labelText = "Text";

  /** Specify the title of the list */
  export let panelText = "Comments";

  /**
   * Specify the heading level of the title, to fit the page outline. Inside a
   * `Section`, defaults to one level below the section's heading; otherwise
   * to 2.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the text shown without annotations */
  export let emptyText = "No comments";

  /**
   * Specify the text at words that were changed after the comment.
   * @type {(quote: string) => string}
   */
  export let changedText = (quote) => `Changed since, it was “${quote}”`;

  /** Specify the text at words that are no longer in the text */
  export let goneText = "This text is no longer in the document";

  /** Set an id for the element */
  export let id = useId("text-annotations");

  /**
   * Obtain a reference to the element
   * @bindable readonly
   */
  export let ref = null;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    onMount,
    tick,
  } from "svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import { isPointerFocus } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { createAnnotationPlaces } from "./annotation-places.js";
  import { createTextIndex, toDomRange } from "./text-index.js";
  import { createTextMarks, toSegments } from "./text-marks.js";

  /** The words are looked for after a pause, not on each key. */
  const PAUSE = 300;
  /** The space left above and below words that the text scrolls to. */
  const MARGIN = 16;
  /** Longer than any line, and short enough to hear as the name of a button. */
  const MAX_WORDS = 160;
  const CONTROL =
    "a[href], button, input, select, textarea, label, summary, [role='button'], [role='link']";

  const { ChevronDown = BuiltinChevronDown, ChevronUp = BuiltinChevronUp } =
    getIconContext();
  const dispatch = createEventDispatcher();
  const sectionLevel = getContext("carbon:Section");
  createIdScope(id);

  const places = createAnnotationPlaces();
  const marks = createTextMarks();

  /** @type {null | HTMLDivElement} */
  let textRef = null;
  /** @type {null | HTMLOListElement} */
  let listRef = null;

  let mounted = false;
  /** Counts how often the text was read again. */
  let version = 0;
  /**
   * What the page shows, or `null` after a change to it.
   * @type {import("./text-index.js").TextIndex | null}
   */
  let index = null;
  /** @type {MutationObserver | undefined} */
  let observer;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let pause;
  /** The active annotation as this component knows it. */
  let knownId = activeId;
  /** The annotation to go to once it is here, and its words are too. */
  let awaitedId = activeId;
  /** The entry that was pressed last. Safari doesn't focus a button for it. */
  /** @type {Annotation["id"] | null} */
  let pressedId = null;

  function readText() {
    if (observer?.takeRecords().length) index = null;
    if (!index && textRef) index = createTextIndex(textRef);
    return index?.text ?? "";
  }

  function handleMutations() {
    index = null;
    if (pause === undefined) version++;
    clearTimeout(pause);
    pause = setTimeout(() => {
      pause = undefined;
      if (!index) version++;
    }, PAUSE);
  }

  /**
   * The quote can be in another direction than the text around it.
   * @param {string} text
   * @param {string} quote
   */
  function splitAt(text, quote) {
    const at = text.indexOf(quote);
    return at === -1
      ? [text, "", ""]
      : [text.slice(0, at), quote, text.slice(at + quote.length)];
  }

  /** @param {string} words */
  const shorten = (words) =>
    words.length > MAX_WORDS ? `${words.slice(0, MAX_WORDS)}…` : words;

  /**
   * @param {ReadonlyArray<Annotation>} list
   * @param {boolean} isMounted
   * @param {number} _version
   */
  function toRows(list, isMounted, _version) {
    const text = isMounted ? readText() : "";
    // A text that is still to come says nothing about the words.
    const found = text ? places.locate(text, list) : null;
    return list
      .map((annotation) => {
        const { range, quote } = annotation;
        const place = found?.get(annotation.id) ?? {
          ...range,
          status: /** @type {"found"} */ ("found"),
        };
        const { start, end, status } = place;
        const words = status === "changed" ? text.slice(start, end) : quote;
        return { annotation, start, end, status, words: shorten(words) };
      })
      .sort((a, b) => a.start - b.start || b.end - a.end);
  }

  /**
   * @param {ReturnType<typeof toRows>} list
   * @param {Annotation["id"] | null | undefined} current
   */
  function paint(list, current) {
    const text = index;
    if (!mounted || !text) return;
    const marked = list.filter((row) => row.status !== "gone");
    marks.paint(
      toSegments(
        marked.filter((row) => !row.annotation.done),
        marked.find((row) => row.annotation.id === current),
      ),
      (start, end) => toDomRange(text, start, end),
    );
  }

  /** @param {Annotation["id"]} rowId */
  function getRange(rowId) {
    if (observer?.takeRecords().length) handleMutations();
    readText();
    const row = rows.find(({ annotation }) => annotation.id === rowId);
    return row && index && row.status !== "gone"
      ? toDomRange(index, row.start, row.end)
      : null;
  }

  /** @param {Annotation["id"]} rowId */
  function getEntry(rowId) {
    const at = rows.findIndex(({ annotation }) => annotation.id === rowId);
    const entry = listRef?.children[at];
    return entry instanceof HTMLElement ? entry : null;
  }

  /**
   * Scrolls the box only, only as far as needed, never the page.
   * @param {HTMLElement | null} box
   * @param {{ getBoundingClientRect: () => DOMRect } | null} target
   * @param {number} margin
   */
  function scrollTo(box, target, margin) {
    if (!box || !target) return;
    // jsdom doesn't measure a range.
    const rect = target.getBoundingClientRect?.();
    if (!rect?.height) return;
    const { top, bottom } = rect;
    const outer = box.getBoundingClientRect();
    const start = outer.top + box.clientTop + margin;
    const end = outer.top + box.clientTop + box.clientHeight - margin;
    if (top < start || bottom - top > end - start) box.scrollTop += top - start;
    else if (bottom > end) box.scrollTop += bottom - end;
  }

  /** @param {HTMLElement | null} entry */
  function showEntry(entry) {
    if (!listRef || !entry) return;
    const { activeElement } = document;
    // Of an entry that is higher than the list, what is being used.
    const used =
      entry.offsetHeight > listRef.clientHeight &&
      entry.contains(activeElement) &&
      activeElement;
    scrollTo(
      listRef,
      used ? (used.closest(".bx--comment-field") ?? used) : entry,
      0,
    );
  }

  /** @param {Annotation["id"]} rowId */
  function show(rowId) {
    awaitedId = null;
    scrollTo(textRef, getRange(rowId), MARGIN);
    showEntry(getEntry(rowId));
  }

  function arrive() {
    const row = rows.find(({ annotation }) => annotation.id === awaitedId);
    if (!row) return;
    // The rest of the text can still come.
    if (row.status === "gone") showEntry(getEntry(row.annotation.id));
    else show(row.annotation.id);
  }

  function stopWaiting() {
    awaitedId = null;
  }

  /**
   * Keeps in view what opens in the active entry, such as the row with
   * "Send".
   * @param {HTMLElement} entry
   * @param {boolean} isActive
   */
  function watchHeight(entry, isActive) {
    let height = 0;
    /** @type {(() => void) | undefined} */
    let stop;

    /** @param {boolean} watches */
    function update(watches) {
      stop?.();
      stop = undefined;
      if (!watches) return;
      height = entry.offsetHeight;
      stop = observeResize(entry, () => {
        const before = height;
        height = entry.offsetHeight;
        const isUsed =
          entry.contains(document.activeElement) ||
          (document.activeElement === document.body && pressedId === activeId);
        if (height > before && isUsed) showEntry(entry);
      });
    }

    update(isActive);
    return { update, destroy: () => stop?.() };
  }

  /**
   * @param {Annotation["id"]} rowId
   * @param {boolean} [keepsPlace] - The entry was used, so it stays where it is.
   */
  async function activate(rowId, keepsPlace = false) {
    const top = keepsPlace
      ? getEntry(rowId)?.getBoundingClientRect().top
      : null;
    knownId = rowId;
    activeId = rowId;
    await tick();
    const entry = getEntry(rowId);
    if (listRef && entry && top != null)
      listRef.scrollTop += entry.getBoundingClientRect().top - top;
    show(rowId);
  }

  async function toggle() {
    open = !open;
    await tick();
    if (open && activeId != null) show(activeId);
  }

  /** @param {Annotation["id"] | null | undefined} next */
  function follow(next) {
    if (!mounted || next === knownId) return;
    knownId = next;
    awaitedId = next;
    if (next != null) open = true;
  }

  /**
   * The active annotation can go, such as with its last comment.
   * @param {ReadonlyArray<Annotation>} list
   */
  function leaveRemoved(list) {
    if (!mounted || activeId == null) return;
    const ids = new Set(list.map((annotation) => annotation.id));
    const at = rows.findIndex(({ annotation }) => annotation.id === activeId);
    // One that wasn't here before is still to come.
    if (at === -1 || ids.has(activeId)) return;
    const hadFocus = getEntry(activeId)?.contains(document.activeElement);
    const near = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()].filter(
      ({ annotation }) => ids.has(annotation.id),
    );
    knownId = null;
    activeId = null;
    if (hadFocus) tick().then(() => focusFirst(near));
  }

  /** @param {typeof rows} near */
  function focusFirst(near) {
    const words = near
      .map(({ annotation }) =>
        getEntry(annotation.id)?.querySelector(
          "button.bx--text-annotations__quote",
        ),
      )
      .find((button) => button instanceof HTMLElement);
    const target = words instanceof HTMLElement ? words : textRef;
    target?.focus({ preventScroll: true });
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  function getCaret(x, y) {
    const position = document.caretPositionFromPoint?.(x, y);
    if (position) return { node: position.offsetNode, offset: position.offset };
    const range = document.caretRangeFromPoint?.(x, y);
    return range
      ? { node: range.startContainer, offset: range.startOffset }
      : null;
  }

  /** @param {MouseEvent} event */
  function handleTextClick(event) {
    const { target, clientX: x, clientY: y } = event;
    if (event.defaultPrevented || !(target instanceof Element)) return;
    if (target.closest(CONTROL)) return;
    if (getSelection()?.isCollapsed === false) return;
    const caret = getCaret(x, y);
    if (!caret) return;
    const pressed = rows
      .filter(({ annotation, status }) => {
        if (status === "gone") return false;
        if (annotation.done && annotation.id !== activeId) return false;
        const range = getRange(annotation.id);
        // The nearest character counts as pressed, also beside a line.
        return (
          range?.isPointInRange(caret.node, caret.offset) &&
          Array.from(range.getClientRects()).some(
            (rect) =>
              x >= rect.left &&
              x <= rect.right &&
              y >= rect.top - 4 &&
              y <= rect.bottom + 4,
          )
        );
      })
      .sort((a, b) => a.end - a.start - (b.end - b.start));
    if (pressed.length === 0) return;
    const at = pressed.findIndex(
      ({ annotation }) => annotation.id === activeId,
    );
    open = true;
    activate(pressed[(at + 1) % pressed.length].annotation.id);
  }

  /** @param {Annotation["id"]} rowId */
  function goTo(rowId) {
    if (rowId === activeId) show(rowId);
    else activate(rowId, true);
  }

  /**
   * @param {FocusEvent & { currentTarget: HTMLElement }} event
   * @param {Annotation["id"]} rowId
   */
  function handleFocusIn(event, rowId) {
    // The field of the entry above goes, which moves what is being pressed.
    // The click follows.
    if (rowId === activeId || isPointerFocus(event.currentTarget)) return;
    activate(rowId, true);
  }

  /** @param {Annotation["id"]} rowId */
  function handleEntryClick(rowId) {
    // The press can have taken the entry away, such as "Delete".
    if (!rows.some(({ annotation }) => annotation.id === rowId)) return;
    pressedId = rowId;
    if (rowId !== activeId) activate(rowId, true);
  }

  /** @param {KeyboardEvent} event */
  async function handlePanelKeydown(event) {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const { target } = event;
    if (
      (target instanceof HTMLTextAreaElement ||
        target instanceof HTMLInputElement) &&
      target.value.trim()
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    open = false;
    const rowId = activeId;
    const range = rowId == null ? null : getRange(rowId);
    textRef?.focus({ preventScroll: true });
    // Reading goes on from the words.
    if (range)
      getSelection()?.collapse(range.startContainer, range.startOffset);
    await tick();
    if (rowId != null) scrollTo(textRef, getRange(rowId), MARGIN);
  }

  onMount(() => {
    observer = new MutationObserver(handleMutations);
    if (textRef)
      observer.observe(textRef, {
        characterData: true,
        childList: true,
        subtree: true,
      });
    mounted = true;
    return () => {
      mounted = false;
      observer?.disconnect();
      clearTimeout(pause);
      marks.clear();
    };
  });

  function report() {
    if (!mounted || !index?.text) return;
    arrive();
    const changes = places.getChanges(
      index.text,
      annotations,
      new Map(rows.map((row) => [row.annotation.id, row])),
    );
    if (changes.length > 0) dispatch("reanchor", { changes });
  }

  // After the observer, which hears of a text that changed in this update.
  afterUpdate(() => queueMicrotask(report));

  $: follow(activeId);
  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2)
  }`;
  $: leaveRemoved(annotations);
  $: rows = toRows(annotations, mounted, version);
  $: paint(rows, activeId);
  $: openCount = annotations.filter(({ done }) => !done).length;
</script>

<div
  {...$$restProps}
  bind:this={ref}
  {id}
  class={["bx--text-annotations", $$restProps.class].filter(Boolean).join(" ")}
>
  <div
    class:bx--text-annotations__panes={true}
    class:bx--text-annotations__panes--open={open}
  >
    <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
    <div
      bind:this={textRef}
      role="region"
      aria-label={labelText}
      tabindex="0"
      class:bx--text-annotations__text={true}
      on:click={handleTextClick}
      on:pointerdown={stopWaiting}
      on:wheel|passive={stopWaiting}
      on:touchmove|passive={stopWaiting}
      on:keydown={stopWaiting}
    >
      <slot />
    </div>
    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
    <section
      aria-label={panelText}
      class:bx--text-annotations__panel={true}
      on:keydown={handlePanelKeydown}
    >
      <svelte:element
        this={headingTag}
        class:bx--text-annotations__title={true}
      >
        <span class:bx--text-annotations__heading={true}>
          <span class:bx--text-annotations__name={true}>
            <span>{panelText}</span>
            {#if annotations.length > 0}
              <span class:bx--text-annotations__count={true}>{openCount}</span>
            {/if}
          </span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="{id}-list"
          class:bx--text-annotations__toggle={true}
          on:click={toggle}
        >
          <span class:bx--text-annotations__name={true}>
            <span>{panelText}</span>
            {#if annotations.length > 0}
              <span class:bx--text-annotations__count={true}>{openCount}</span>
            {/if}
          </span>
          <svelte:component this={open ? ChevronDown : ChevronUp} />
        </button>
      </svelte:element>
      <div id="{id}-list" class:bx--text-annotations__content={true}>
        {#if rows.length > 0}
          <ol
            bind:this={listRef}
            class:bx--text-annotations__list={true}
            on:pointerdown={stopWaiting}
            on:wheel|passive={stopWaiting}
            on:touchmove|passive={stopWaiting}
          >
            {#each rows as { annotation, status, words } (annotation.id)}
              {@const active = annotation.id === activeId}
              <!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
              <li
                class:bx--text-annotations__entry={true}
                class:bx--text-annotations__entry--active={active}
                class:bx--text-annotations__entry--done={annotation.done}
                use:watchHeight={active}
                on:focusin={(event) => handleFocusIn(event, annotation.id)}
                on:click={() => handleEntryClick(annotation.id)}
              >
                {#if status === "gone"}
                  <p class:bx--text-annotations__gone={true}>
                    <span
                      dir="auto"
                      class:bx--text-annotations__words={true}
                      use:titleWhenTruncated><s>{words}</s></span
                    >
                  </p>
                  <p class:bx--text-annotations__state={true}>{goneText}</p>
                {:else}
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    class:bx--text-annotations__quote={true}
                    on:click|stopPropagation={() => goTo(annotation.id)}
                  >
                    <span
                      dir="auto"
                      class:bx--text-annotations__words={true}
                      use:titleWhenTruncated>{words}</span
                    >
                  </button>
                  {#if status === "changed"}
                    {@const was = shorten(annotation.quote)}
                    {@const [before, quote, after] = splitAt(
                      changedText(was),
                      was,
                    )}
                    <p class:bx--text-annotations__state={true}>
                      {before}<bdi>{quote}</bdi>{after}
                    </p>
                  {/if}
                {/if}
                <slot name="thread" {annotation} {active} {status} />
              </li>
            {/each}
          </ol>
        {:else}
          <p class:bx--text-annotations__empty={true}>{emptyText}</p>
        {/if}
      </div>
    </section>
  </div>
</div>
