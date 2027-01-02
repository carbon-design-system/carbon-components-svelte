<script>
  /**
   * @template {TextAnnotation} [Annotation=TextAnnotation]
   */

  /**
   * @typedef {import("../Mentions/Mentions.svelte").Mention} TextAnnotationMention
   * @typedef {import("../Mentions/Mentions.svelte").MentionTrigger} TextAnnotationTrigger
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
   * @event {{ text: string; mentions: TextAnnotationMention[]; range: { start: number; end: number }; quote: string; prefix: string; suffix: string }} comment - Fires when the user sends a comment on words they selected. Add an annotation with its `range`, `quote`, `prefix` and `suffix`. Call `preventDefault()` to keep the field open.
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

  /** Set to `true` to leave out the button that comments on selected words */
  export let readonly = false;

  /** Specify the text of the new comment that isn't sent yet */
  export let value = "";

  /**
   * The mentions in `value`.
   * @type {TextAnnotationMention[]}
   * @bindable writable
   */
  export let mentions = [];

  /**
   * Specify what can be mentioned in a new comment, as the `triggers` of
   * `Mentions`.
   * @type {ReadonlyArray<TextAnnotationTrigger>}
   */
  export let triggers = [];

  /**
   * Specify the text beside the buttons of a new comment, such as who gets a
   * message.
   * @type {((draft: { text: string; mentions: ReadonlyArray<TextAnnotationMention> }) => string) | undefined}
   */
  export let helperText = undefined;

  /** Specify the text of the button at selected words, and the name of the field */
  export let commentText = "Comment";

  /** Specify the text of the button that sends a new comment */
  export let sendText = "Send";

  /** Specify the text of the button that drops a new comment */
  export let cancelText = "Cancel";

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
  import Button from "../Button/Button.svelte";
  import CommentField from "../CommentField/CommentField.svelte";
  import BuiltinAddComment from "../icons/AddComment.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import { isPointerFocus } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { createAnnotationPlaces } from "./annotation-places.js";
  import { createTextAnchor } from "./text-anchor.js";
  import { createTextIndex, toDomRange, toTextRange } from "./text-index.js";
  import { createTextMarks, toSegments } from "./text-marks.js";

  /** The words are looked for after a pause, not on each key. */
  const PAUSE = 300;
  /** The space left above and below words that the text scrolls to. */
  const MARGIN = 16;
  /** Longer than any line, and short enough to hear as the name of a button. */
  const MAX_WORDS = 160;
  const CONTROL =
    "a[href], button, input, select, textarea, label, summary, [role='button'], [role='link']";

  /** The `id` of the new comment in the list. */
  const DRAFT = "\0new";
  /** The space between the selected words and the button, and beside it. */
  const GAP = 4;
  /** Clears the handle that a phone draws under the end of a selection. */
  const HANDLE_GAP = 28;

  const {
    AddComment = BuiltinAddComment,
    ChevronDown = BuiltinChevronDown,
    ChevronUp = BuiltinChevronUp,
  } = getIconContext();
  const dispatch = createEventDispatcher();
  const sectionLevel = getContext("carbon:Section");
  const localeContext = getLocaleContext();
  createIdScope(id);

  const places = createAnnotationPlaces();
  const marks = createTextMarks();

  /** @type {null | HTMLDivElement} */
  let textRef = null;
  /** @type {null | HTMLDivElement} */
  let contentRef = null;
  /** @type {null | HTMLOListElement} */
  let listRef = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let buttonRef = null;
  /** @type {null | HTMLTextAreaElement} */
  let fieldRef = null;

  /**
   * The selected words, while the button for them shows.
   * @type {{ start: number; end: number } | null}
   */
  let selected = null;
  /**
   * What the pointer went down on.
   * @type {"text" | "button" | null}
   */
  let pressed = null;
  let isTouch = false;
  /** @type {{ left: number; top: number } | null} */
  let position = null;
  /**
   * The words of the new comment.
   * @type {import("./text-anchor.js").TextAnchor | null}
   */
  let draft = null;
  let isDraftActive = false;
  /**
   * The words of a comment that was sent, until its annotation comes.
   * @type {import("./text-anchor.js").TextAnchor | null}
   */
  let sent = null;
  /**
   * The annotations before this update.
   * @type {Set<Annotation["id"]>}
   */
  let knownIds = new Set();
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
    if (!index && contentRef) index = createTextIndex(contentRef);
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
   * @param {import("./text-anchor.js").TextAnchor | null} newAnchor
   * @param {boolean} isMounted
   * @param {number} _version
   */
  function toRows(list, newAnchor, isMounted, _version) {
    const text = isMounted ? readText() : "";
    const anchors = [
      ...list.map((annotation) => ({ ...annotation, annotation })),
      ...(newAnchor ? [{ ...newAnchor, id: DRAFT, annotation: null }] : []),
    ];
    // A text that is still to come says nothing about the words.
    const found = text ? places.locate(text, anchors) : null;
    return anchors
      .map(({ id: rowId, annotation, range, quote }) => {
        const place = found?.get(rowId) ?? {
          ...range,
          status: /** @type {"found"} */ ("found"),
        };
        const { start, end, status } = place;
        return {
          id: rowId,
          annotation,
          done: Boolean(annotation?.done),
          quote,
          words: shorten(status === "changed" ? text.slice(start, end) : quote),
          start,
          end,
          status,
        };
      })
      .sort((a, b) => a.start - b.start || b.end - a.end);
  }

  /**
   * @param {ReturnType<typeof toRows>} list
   * @param {string | number | null | undefined} active
   */
  function paint(list, active) {
    const text = index;
    if (!mounted || !text) return;
    const marked = list.filter((row) => row.status !== "gone");
    marks.paint(
      toSegments(
        marked.filter((row) => !row.done),
        marked.find((row) => row.id === active),
      ),
      (start, end) => toDomRange(text, start, end),
    );
  }

  /** @param {Annotation["id"]} rowId */
  function getRange(rowId) {
    if (observer?.takeRecords().length) handleMutations();
    readText();
    const row = rows.find((item) => item.id === rowId);
    return row && index && row.status !== "gone"
      ? toDomRange(index, row.start, row.end)
      : null;
  }

  /** @param {Annotation["id"]} rowId */
  function getEntry(rowId) {
    const at = rows.findIndex((row) => row.id === rowId);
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
    const row = rows.find((item) => item.id === awaitedId);
    if (!row) return;
    // The rest of the text can still come.
    if (row.status === "gone") showEntry(getEntry(row.id));
    else show(row.id);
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
          (document.activeElement === document.body && pressedId === current);
        if (height > before && isUsed) showEntry(entry);
      });
    }

    update(isActive);
    return { update, destroy: () => stop?.() };
  }

  /** A new comment without a text goes. One with a text waits in the list. */
  function leaveDraft() {
    isDraftActive = false;
    if (!value.trim()) draft = null;
  }

  function dropDraft() {
    draft = null;
    isDraftActive = false;
    value = "";
    mentions = [];
  }

  /**
   * @param {Annotation["id"]} rowId
   * @param {boolean} [keepsPlace] - The entry was used, so it stays where it is.
   */
  async function activate(rowId, keepsPlace = false) {
    const top = keepsPlace
      ? getEntry(rowId)?.getBoundingClientRect().top
      : null;
    if (rowId === DRAFT) isDraftActive = true;
    else leaveDraft();
    knownId = rowId === DRAFT ? null : rowId;
    activeId = knownId;
    await tick();
    const entry = getEntry(rowId);
    if (listRef && entry && top != null)
      listRef.scrollTop += entry.getBoundingClientRect().top - top;
    show(rowId);
  }

  async function toggle() {
    open = !open;
    await tick();
    if (open && current != null) show(current);
  }

  /** @param {Annotation["id"] | null | undefined} next */
  function follow(next) {
    if (!mounted || next === knownId) return;
    knownId = next;
    awaitedId = next;
    if (next == null) return;
    leaveDraft();
    open = true;
  }

  /**
   * The active annotation can go, such as with its last comment.
   * @param {ReadonlyArray<Annotation>} list
   */
  function leaveRemoved(list) {
    if (!mounted || activeId == null) return;
    const ids = new Set(list.map((annotation) => annotation.id));
    const at = rows.findIndex((row) => row.id === activeId);
    // One that wasn't here before is still to come.
    if (at === -1 || ids.has(activeId)) return;
    const hadFocus = getEntry(activeId)?.contains(document.activeElement);
    const near = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()].filter(
      (row) => row.id === DRAFT || ids.has(row.id),
    );
    knownId = null;
    activeId = null;
    if (hadFocus) tick().then(() => focusFirst(near));
  }

  /** @param {typeof rows} near */
  function focusFirst(near) {
    const words = near
      .map((row) =>
        getEntry(row.id)?.querySelector("button.bx--text-annotations__quote"),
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
    const marked = rows
      .filter(({ id: rowId, done, status }) => {
        if (status === "gone" || (done && rowId !== current)) return false;
        const range = getRange(rowId);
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
    if (marked.length === 0) return;
    const at = marked.findIndex((row) => row.id === current);
    open = true;
    activate(marked[(at + 1) % marked.length].id);
  }

  /** @param {Annotation["id"]} rowId */
  function goTo(rowId) {
    if (rowId === current) show(rowId);
    else activate(rowId, true);
  }

  /**
   * @param {FocusEvent & { currentTarget: HTMLElement }} event
   * @param {Annotation["id"]} rowId
   */
  function handleFocusIn(event, rowId) {
    // The field of the entry above goes, which moves what is being pressed.
    // The click follows.
    if (rowId === current || isPointerFocus(event.currentTarget)) return;
    activate(rowId, true);
  }

  /** @param {Annotation["id"]} rowId */
  function handleEntryClick(rowId) {
    // The press can have taken the entry away, such as "Send" or "Delete".
    if (!rows.some((row) => row.id === rowId)) return;
    pressedId = rowId;
    if (rowId !== current) activate(rowId, true);
  }

  /**
   * Reading goes on from the words.
   * @param {Range | null} range
   */
  async function goBack(range) {
    open = false;
    textRef?.focus({ preventScroll: true });
    if (range)
      getSelection()?.collapse(range.startContainer, range.startOffset);
    await tick();
    scrollTo(textRef, range, MARGIN);
  }

  /** @param {KeyboardEvent} event */
  function handlePanelKeydown(event) {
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
    const range = current == null ? null : getRange(current);
    if (isDraftActive) leaveDraft();
    goBack(range);
  }

  async function readSelection() {
    const selection = getSelection();
    selected = null;
    if (
      readonly ||
      !selection?.rangeCount ||
      selection.isCollapsed ||
      !contentRef?.contains(selection.anchorNode)
    )
      return;
    readText();
    if (!index) return;
    const words = toTextRange(index, selection.getRangeAt(0));
    if (words.start === words.end) return;
    selected = words;
    await tick();
    placeButton();
  }

  /** Below the end of the words. Without room there, above their start. */
  function placeButton() {
    if (!selected || !index || !textRef || !buttonRef) return;
    const { start, end } = selected;
    const first = toDomRange(index, start, start + 1);
    const last = toDomRange(index, end - 1, end);
    const parent = last?.startContainer.parentElement;
    // jsdom doesn't measure a range.
    const top = first?.getBoundingClientRect?.();
    const bottom = last?.getBoundingClientRect?.();
    if (!parent || !top || !bottom) return;
    const outer = textRef.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = buttonRef;
    const isRtl = getComputedStyle(parent).direction === "rtl";
    const gap = isTouch ? HANDLE_GAP : GAP;
    const maxX = textRef.clientWidth - width - GAP;
    const maxY = textRef.clientHeight - height - GAP;
    const below = bottom.bottom - outer.top + gap;
    const above = top.top - outer.top - gap - height;
    const isAbove = below > maxY && above >= GAP && above <= maxY;
    const x = isAbove
      ? top[isRtl ? "right" : "left"]
      : bottom[isRtl ? "left" : "right"];
    const y = isAbove ? above : below;
    position = {
      left:
        Math.max(GAP, Math.min(x - outer.left - width / 2, maxX)) +
        textRef.scrollLeft,
      top: Math.max(GAP, Math.min(y, maxY)) + textRef.scrollTop,
    };
  }

  function handleSelectionChange() {
    if (pressed === null && !isButton(document.activeElement)) readSelection();
  }

  /** @param {HTMLElement | null} target */
  function focusBesideWords(target) {
    const selection = getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    target?.focus({ preventScroll: true });
    // Safari drops a selection that the focus leaves.
    if (selection?.isCollapsed && range && !range.collapsed)
      selection.addRange(range);
  }

  /** @param {FocusEvent} event */
  function handleFocusOut({ target }) {
    if (isButton(target)) tick().then(handleSelectionChange);
  }

  /** @param {EventTarget | null} target */
  const isButton = (target) =>
    target instanceof Node && buttonRef?.contains(target) === true;

  /** @param {PointerEvent} event */
  function handlePointerDown({ target, pointerType }) {
    stopWaiting();
    isTouch = pointerType === "touch";
    if (isButton(target)) pressed = "button";
    else if (target instanceof Node && contentRef?.contains(target))
      pressed = "text";
  }

  /** @param {MouseEvent} event */
  function handleMouseDown(event) {
    // Keeps the selection.
    if (isButton(event.target)) event.preventDefault();
  }

  /** @param {PointerEvent} event */
  function handlePointerUp({ target }) {
    // The click on the button follows.
    if (pressed === null || (pressed === "button" && isButton(target))) return;
    pressed = null;
    readSelection();
  }

  /** @param {KeyboardEvent} event */
  function handleTextKeydown(event) {
    stopWaiting();
    const { key, target } = event;
    if (!selected || event.defaultPrevented) return;
    const isOnButton = isButton(target);
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      getSelection()?.collapseToEnd();
      selected = null;
      if (isOnButton) textRef?.focus({ preventScroll: true });
    } else if (key === "Tab" && isOnButton && event.shiftKey) {
      event.preventDefault();
      focusBesideWords(textRef);
    } else if (key === "Tab" && target === textRef && !event.shiftKey) {
      event.preventDefault();
      focusBesideWords(buttonRef);
    }
  }

  async function startDraft() {
    pressed = null;
    if (!selected || !index) return;
    sent = null;
    draft = createTextAnchor(index.text, selected.start, selected.end);
    selected = null;
    getSelection()?.removeAllRanges();
    open = true;
    await activate(DRAFT);
    fieldRef?.focus({ preventScroll: true });
  }

  function cancelDraft() {
    const range = getRange(DRAFT);
    dropDraft();
    goBack(range);
  }

  /** @param {CustomEvent<{ text: string; mentions: TextAnnotationMention[] }>} event */
  async function send(event) {
    const text = readText();
    const row = rows.find((item) => item.id === DRAFT);
    if (!draft || !row) return;
    const anchor =
      row.status === "gone"
        ? draft
        : createTextAnchor(text, row.start, row.end);
    const range = getRange(DRAFT);
    sent = anchor;
    if (
      !dispatch("comment", { ...event.detail, ...anchor }, { cancelable: true })
    ) {
      event.preventDefault();
      return;
    }
    dropDraft();
    await tick();
    if (sent) goBack(range);
  }

  /**
   * The annotation of a comment that was sent takes its place.
   * @param {ReadonlyArray<Annotation>} list
   */
  function settle(list) {
    if (!sent) return;
    const { quote, range } = sent;
    const added = list.find(
      (annotation) =>
        annotation.quote === quote &&
        annotation.range.start === range.start &&
        annotation.range.end === range.end &&
        !knownIds.has(annotation.id),
    );
    if (!added) return;
    sent = null;
    const { id: addedId } = added;
    const hadFocus = fieldRef !== null && document.activeElement === fieldRef;
    if (draft) dropDraft();
    if (activeId != null && !hadFocus) return;
    knownId = addedId;
    activeId = addedId;
    tick().then(() => {
      show(addedId);
      if (hadFocus)
        getEntry(addedId)
          ?.querySelector("button")
          ?.focus({ preventScroll: true });
    });
  }

  /** @param {ReadonlyArray<Annotation>} list */
  function readIds(list) {
    knownIds = new Set(list.map((annotation) => annotation.id));
  }

  onMount(() => {
    observer = new MutationObserver(handleMutations);
    if (contentRef)
      observer.observe(contentRef, {
        characterData: true,
        childList: true,
        subtree: true,
      });
    document.addEventListener("selectionchange", handleSelectionChange);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    // The text wraps anew.
    const stop = textRef ? observeResize(textRef, placeButton) : undefined;
    mounted = true;
    return () => {
      mounted = false;
      stop?.();
      document.removeEventListener("selectionchange", handleSelectionChange);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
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
      new Map(rows.map((row) => [row.id, row])),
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
  $: settle(annotations);
  $: readIds(annotations);
  $: current = isDraftActive ? DRAFT : activeId;
  $: rows = toRows(annotations, draft, mounted, version);
  $: paint(rows, current);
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
      on:keydown={handleTextKeydown}
      on:pointerdown={handlePointerDown}
      on:mousedown={handleMouseDown}
      on:click={handleTextClick}
      on:focusout={handleFocusOut}
      on:wheel|passive={stopWaiting}
      on:touchmove|passive={stopWaiting}
    >
      <div bind:this={contentRef}>
        <slot />
      </div>
      {#if selected && !readonly}
        <div
          class:bx--text-annotations__tool={true}
          style:left={position ? `${position.left}px` : undefined}
          style:top={position ? `${position.top}px` : undefined}
        >
          <Button
            bind:ref={buttonRef}
            kind="secondary"
            size="small"
            icon={AddComment}
            on:click={startDraft}>{commentText}</Button
          >
        </div>
      {/if}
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
              <span class:bx--text-annotations__count={true}
                >{openCount.toLocaleString($localeContext.locale)}</span
              >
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
              <span class:bx--text-annotations__count={true}
                >{openCount.toLocaleString($localeContext.locale)}</span
              >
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
            {#each rows as row (row.id)}
              {@const { annotation, status, words } = row}
              {@const active = row.id === current}
              <!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
              <li
                class:bx--text-annotations__entry={true}
                class:bx--text-annotations__entry--active={active}
                class:bx--text-annotations__entry--done={row.done}
                use:watchHeight={active}
                on:focusin={(event) => handleFocusIn(event, row.id)}
                on:click={() => handleEntryClick(row.id)}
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
                    on:click|stopPropagation={() => goTo(row.id)}
                  >
                    <span
                      dir="auto"
                      class:bx--text-annotations__words={true}
                      use:titleWhenTruncated>{words}</span
                    >
                  </button>
                  {#if status === "changed"}
                    {@const was = shorten(row.quote)}
                    {@const [before, quote, after] = splitAt(
                      changedText(was),
                      was,
                    )}
                    <p class:bx--text-annotations__state={true}>
                      {before}<bdi>{quote}</bdi>{after}
                    </p>
                  {/if}
                {/if}
                {#if annotation}
                  <slot name="thread" {annotation} {active} {status} />
                {:else}
                  <div class:bx--text-annotations__new={true}>
                    <CommentField
                      class="bx--comment-field--flush"
                      open
                      bind:ref={fieldRef}
                      bind:value
                      bind:mentions
                      labelText={commentText}
                      helperText={helperText?.({ text: value, mentions }) ?? ""}
                      {sendText}
                      {cancelText}
                      {triggers}
                      on:cancel={cancelDraft}
                      on:submit={send}
                    />
                  </div>
                {/if}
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
