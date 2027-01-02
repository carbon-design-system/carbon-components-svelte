<script>
  /**
   * @typedef {{ type: string | null; text: string }} CodeHintToken
   * @typedef {object} CodeHintItem
   * @property {string} text - The name, which is also what is written
   * @property {string} [secondary] - What it is, at the end of the row, such as its type
   * @property {string | { code: string }} [group] - The heading it stands under, as `{ code }` for one that is code, such as a type
   * @property {string} [code] - Its declaration, shown beside the list
   * @property {string} [description] - What it does, shown beside the list
   * @property {string} [insertText] - Written in place of `text`
   * @typedef {object} CodeHintContext
   * @property {string} code - The whole code
   * @property {string} before - The line up to the word
   * @property {string} word - What is typed of the word
   * @property {number} line - From 1
   * @property {number} column - Where the word starts, from 1
   * @property {AbortSignal} signal - Aborts once the answer is no longer needed
   */

  /**
   * @event select - Runs before an item is written. `preventDefault()` leaves the code as it is
   * @type {object}
   * @property {CodeHintItem} item
   */

  /** @restProps {div} */

  /**
   * Specify the field, such as the `ref` of a `CodeEditor` or a `TextArea`.
   * @type {null | HTMLTextAreaElement}
   */
  export let field = null;

  /**
   * Specify what can be written, or a function that returns it for the place
   * of the caret. The list shows what has the typed letters, best first.
   * @type {ReadonlyArray<CodeHintItem> | ((context: CodeHintContext) => ReadonlyArray<CodeHintItem> | Promise<ReadonlyArray<CodeHintItem>>)}
   */
  export let items = [];

  /** Specify the characters that open the list before a letter is typed */
  export let openAfter = ".";

  /**
   * Specify a function that returns the tokens of `code`, such as `tokenize`
   * from `carbon-components-svelte/syntax`, to color it.
   * @type {undefined | ((code: string, language: string) => ReadonlyArray<CodeHintToken> | undefined)}
   */
  export let highlight = undefined;

  /** Specify the language that `highlight` gets, such as `"ts"` */
  export let language = "";

  /** Specify the accessible name of the list */
  export let labelText = "Suggestions";

  /** @type {(count: number, locale?: string) => string} */
  const defaultResultsText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "suggestion" : "suggestions"}`;

  /**
   * Specify what screen readers say when the list opens or its length changes.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let resultsText = defaultResultsText;

  /**
   * Whether the list is open.
   * @bindable readonly
   */
  export let open = false;

  /** Set an id for the list */
  export let id = useId("code-hint");

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Kbd from "../Kbd/Kbd.svelte";
  import ListBoxMatch from "../ListBox/ListBoxMatch.svelte";
  import {
    disposeCaretMirror,
    getCaretCoordinates,
  } from "../Mentions/caret-position.js";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import { RESULTS_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { moveIndex } from "../utils/move-index.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import { opensAt, placeAt, rankHints } from "./code-hints.js";

  const localeContext = getLocaleContext();
  const PAGE = 7;
  const DETAIL_REM = 21;
  /** Between the list and the edge of the window. */
  const MARGIN = 8;
  const CODE_EDITOR = ".bx--code-editor";
  const CARET_KEYS = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

  const dispatch = createEventDispatcher();
  const announcer = createAnnouncerChannel(() => field);

  /** @type {null | import("./code-hints.js").CodeHintPlace} */
  let place = null;
  /** @type {ReadonlyArray<CodeHintItem>} */
  let found = [];
  let activeIndex = 0;
  let isWriting = false;
  let isStacked = false;
  let shift = 0;
  /** @type {"bottom" | "top"} */
  let side = "bottom";
  let hasSide = false;
  /** Between the line and the edge of the window, once the side is known. */
  let room = 0;
  /** The word that Escape closed the list of. */
  let dismissedAt = -1;
  /** @type {null | HTMLElement} */
  let anchor = null;
  /** @type {null | HTMLDivElement} */
  let popup = null;
  /** @type {AbortController | undefined} */
  let request;

  $: attach(field);
  $: if (place && typeof items !== "function") found = items;
  $: groups = place ? rankHints(found, place.word) : [];
  $: rows = groups.flatMap((group) => group.rows);
  $: open = rows.length > 0;
  $: active = open ? rows[Math.min(activeIndex, rows.length - 1)] : undefined;
  $: isWritten = active !== undefined && textOf(active.item) === place?.word;
  $: activeId = active && `${id}-${active.index}`;
  $: detail =
    active?.item.code || active?.item.description ? active.item : undefined;
  $: tokens = detail?.code
    ? (highlight?.(detail.code, language) ?? [
        { type: null, text: detail.code },
      ])
    : [];
  $: syncAria(field, open, activeId);
  $: if (open) announceCount(rows.length);
  $: if (open) fit(detail);
  $: followWindow(open);
  $: scrollTo(activeId);

  /** @param {CodeHintItem} item */
  function textOf(item) {
    return item.insertText ?? item.text;
  }

  /** @param {number} count */
  function announceCount(count) {
    announcer.announce(resultsText(count, $localeContext.locale), {
      debounce: RESULTS_ANNOUNCE_DELAY_MS,
    });
  }

  /** @param {string | undefined} rowId */
  async function scrollTo(rowId) {
    if (!rowId) return;
    await tick();
    popup?.querySelector(`#${CSS.escape(rowId)}`)?.scrollIntoView?.({
      block: "nearest",
    });
  }

  /**
   * Keep the list in the editor, or in the window where the editor is too
   * small, and what stands beside it, or below it.
   * @param {unknown} _detail
   */
  async function fit(_detail) {
    await tick();
    if (!popup || !anchor || !field) return;
    const root = document.documentElement;
    const mark = anchor.getBoundingClientRect();
    const editor = field.closest(CODE_EDITOR)?.getBoundingClientRect();
    const size = popup.offsetWidth;
    let min = MARGIN;
    let max = root.clientWidth - MARGIN;
    if (editor && editor.width >= size) {
      min = Math.max(min, editor.left);
      max = Math.min(max, editor.right);
    }
    const word = mark.left - shift;
    const left = word + Math.min(0, Math.max(max - word - size, min - word));
    const base = Number.parseFloat(anchor.style.left) - shift;
    shift = left - word;
    // The mark moves, and the portal with it, or the page would scroll
    // sideways to the empty part of the portal.
    anchor.style.left = `${base + shift}px`;
    const beside =
      DETAIL_REM * Number.parseFloat(getComputedStyle(root).fontSize);
    isStacked = left + size + beside > max;

    // Once for each word, so that the list doesn't jump as it gets shorter.
    if (hasSide) return;
    hasSide = true;
    await tick();
    if (!popup) return;
    const height = Math.max(
      ...[popup, ...popup.children].map((el) =>
        el instanceof HTMLElement ? el.offsetHeight : 0,
      ),
    );
    const below = root.clientHeight - MARGIN - mark.bottom;
    const above = mark.top - MARGIN;
    /** @type {(below: number, above: number) => "bottom" | "top" | undefined} */
    const sideIn = (below, above) => {
      if (height <= below) return "bottom";
      return height <= above ? "top" : undefined;
    };
    side =
      (editor &&
        sideIn(
          Math.min(below, editor.bottom - mark.bottom),
          Math.min(above, mark.top - editor.top),
        )) ??
      sideIn(below, above) ??
      (below < above ? "top" : "bottom");
    measureRoom();
  }

  function measureRoom() {
    if (!anchor || !hasSide) return;
    const { top, bottom } = anchor.getBoundingClientRect();
    room =
      side === "top"
        ? top - MARGIN
        : document.documentElement.clientHeight - MARGIN - bottom;
  }

  /** @type {(() => void)[]} */
  let unlisteners = [];

  // The browser scrolls to the caret after the letter is in the field.
  /** @param {boolean} open */
  function followWindow(open) {
    if (typeof window === "undefined") return;
    for (const unlisten of unlisteners) unlisten();
    unlisteners = open
      ? [
          addPooledListener("scroll", measureRoom, { passive: true }),
          addPooledListener("resize", measureRoom, { passive: true }),
        ]
      : [];
  }

  function dismiss() {
    dismissedAt = place?.start ?? -1;
    close();
  }

  function close() {
    request?.abort();
    place = null;
    found = [];
    hasSide = false;
    room = 0;
    if (field) disposeCaretMirror(field);
  }

  /** @param {boolean} [isAsked] */
  function update(isAsked = false) {
    if (!field || field.readOnly || field.disabled) return;
    const { selectionStart, selectionEnd } = field;
    if (selectionStart !== selectionEnd) return close();
    const next = placeAt(field.value, selectionStart);
    if (!isAsked && !opensAt(next, openAfter)) return close();
    if (!isAsked && next.start === dismissedAt) return;
    dismissedAt = -1;
    const isSameWord = place?.start === next.start;
    place = next;
    activeIndex = 0;
    if (!isSameWord) {
      found = [];
      hasSide = false;
      room = 0;
      moveAnchor(field, next.start);
    }
    read(next);
  }

  /** @param {import("./code-hints.js").CodeHintPlace} place */
  async function read({ code, before, word, line, column }) {
    request?.abort();
    if (typeof items !== "function") {
      found = items;
      return;
    }
    const { signal } = (request = new AbortController());
    const answer = items({ code, before, word, line, column, signal });
    if (!("then" in answer)) {
      found = answer;
      return;
    }
    try {
      const late = await answer;
      if (!signal.aborted) found = late;
    } catch (error) {
      if (signal.aborted) return;
      close();
      throw error;
    }
  }

  /**
   * @param {HTMLTextAreaElement} field
   * @param {number} offset
   */
  function moveAnchor(field, offset) {
    const at = getCaretCoordinates(field, offset);
    if (!anchor || !at) return;
    shift = 0;
    anchor.style.top = `${field.offsetTop + at.top - field.scrollTop}px`;
    anchor.style.left = `${field.offsetLeft + at.left - field.scrollLeft}px`;
    anchor.style.height = `${at.height}px`;
  }

  /** @param {CodeHintItem} item */
  function write(item) {
    if (!field || !place) return;
    const { start, end } = place;
    const text = textOf(item);
    close();
    if (!dispatch("select", { item }, { cancelable: true })) return;

    const expected =
      field.value.slice(0, start) + text + field.value.slice(end);
    isWriting = true;
    field.setSelectionRange(start, end);
    // The only edit that the browser can undo.
    document.execCommand?.("insertText", false, text);
    if (field.value !== expected) {
      field.setRangeText(text, start, end, "end");
      field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    isWriting = false;
    field.setSelectionRange(start + text.length, start + text.length);
  }

  /** @param {Event} event */
  function handleInput(event) {
    if (isWriting || !(event instanceof InputEvent)) return;
    if (event.isComposing) return;
    // Only a key opens the list, not an undo, or a fix that the page writes.
    if (
      place ||
      (event.inputType === "insertText" && event.data?.length === 1)
    ) {
      update();
    }
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (isImeComposition(event)) return;
    if (event.ctrlKey && event.key === " ") {
      stop(event);
      update(true);
      return;
    }
    if (!open || !active) return;
    const { index } = active;
    const last = rows.length - 1;
    if (event.key === "ArrowDown") activeIndex = moveIndex(index, 1, last + 1);
    else if (event.key === "ArrowUp") {
      activeIndex = moveIndex(index, -1, last + 1);
    } else if (event.key === "PageDown") {
      activeIndex = Math.min(index + PAGE, last);
    } else if (event.key === "PageUp") activeIndex = Math.max(index - PAGE, 0);
    else if (event.key === "Escape") dismiss();
    else if (
      (event.key === "Enter" || event.key === "Tab") &&
      !(event.shiftKey || event.ctrlKey || event.metaKey || event.altKey)
    ) {
      if (isWritten) {
        close();
        return;
      }
      write(active.item);
    } else {
      if (CARET_KEYS.has(event.key)) close();
      return;
    }
    stop(event);
  }

  /**
   * Before the field reads the key: Tab would indent, and Escape would let
   * Tab leave.
   * @param {KeyboardEvent} event
   */
  function stop(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  /** @type {null | HTMLTextAreaElement} */
  let attached = null;
  let detach = () => {};

  // A `bind:this` is handed over again on every update.
  /** @param {null | HTMLTextAreaElement} field */
  function attach(field) {
    if (field === attached) return;
    detach();
    attached = field;
    if (!field) return;

    const mark = document.createElement("span");
    mark.className = "bx--code-hint__anchor";
    mark.setAttribute("aria-hidden", "true");
    (field.offsetParent ?? field.parentElement)?.append(mark);
    anchor = mark;

    field.setAttribute("aria-autocomplete", "list");
    field.setAttribute("aria-haspopup", "listbox");
    field.addEventListener("input", handleInput);
    field.addEventListener("keydown", handleKeydown, true);
    field.addEventListener("pointerdown", close);
    field.addEventListener("blur", close);
    detach = () => {
      close();
      field.removeEventListener("input", handleInput);
      field.removeEventListener("keydown", handleKeydown, true);
      field.removeEventListener("pointerdown", close);
      field.removeEventListener("blur", close);
      field.removeAttribute("aria-autocomplete");
      field.removeAttribute("aria-haspopup");
      syncAria(field, false, undefined);
      mark.remove();
      detach = () => {};
    };
  }

  // The field stays a textbox: ARIA allows neither `aria-expanded` on one nor
  // `role="combobox"` on a `<textarea>`.
  /**
   * @param {null | HTMLTextAreaElement} field
   * @param {boolean} isOpen
   * @param {string | undefined} activeId
   */
  function syncAria(field, isOpen, activeId) {
    if (!field) return;
    if (isOpen && activeId) {
      field.setAttribute("aria-controls", id);
      field.setAttribute("aria-activedescendant", activeId);
    } else {
      field.removeAttribute("aria-controls");
      field.removeAttribute("aria-activedescendant");
    }
  }

  onMount(() => {
    const disconnect = announcer.connect();
    return () => {
      disconnect();
      detach();
      followWindow(false);
    };
  });
</script>

{#if anchor}
  <FloatingPortal
    {anchor}
    {open}
    direction={side}
    intrinsicWidth
    intrinsicAlign="start"
    lockDirection="always"
    let:direction
  >
    <!-- Code reads from left to right in any language. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={popup}
      class:bx--code-hint={true}
      class:bx--code-hint--above={direction === "top"}
      class:bx--code-hint--stacked={isStacked && detail !== undefined}
      style:--ccs-code-hint-room={room > 0 ? `${room}px` : undefined}
      style:--ccs-code-hint-detail="{DETAIL_REM}rem"
      dir="ltr"
      on:mousedown|preventDefault
    >
      <!-- axe wants a tab stop on what scrolls. Tab never gets here: it writes
      the active name, and the list closes with the focus. -->
      <div
        role="listbox"
        aria-label={labelText}
        tabindex="0"
        {...$$restProps}
        {id}
        class:bx--code-hint__list={true}
      >
        {#each groups as { heading, isCode, rows: groupRows }, position (heading)}
          {@const isNamed = heading !== "" && groups.length > 1}
          <div
            role={isNamed ? "group" : "presentation"}
            aria-labelledby={isNamed ? `${id}-group-${position}` : undefined}
            class:bx--code-hint__group={true}
          >
            {#if isNamed}
              <div
                id="{id}-group-{position}"
                role="presentation"
                class:bx--code-hint__heading={true}
                class:bx--code-hint__heading--code={isCode}
              >
                {heading}
              </div>
            {/if}
            {#each groupRows as { item, indices, index } (index)}
              {@const isActive = index === active?.index}
              <!-- The field has the focus and its keys. -->
              <!-- svelte-ignore a11y-click-events-have-key-events -->
              <div
                id="{id}-{index}"
                role="option"
                tabindex="-1"
                aria-selected={isActive}
                aria-describedby={isActive && detail
                  ? `${id}-detail`
                  : undefined}
                class:bx--code-hint__option={true}
                class:bx--code-hint__option--active={isActive}
                on:click={() => write(item)}
              >
                <span class:bx--code-hint__name={true}
                  ><ListBoxMatch text={item.text} {indices} /></span
                >
                <span class:bx--code-hint__secondary={true}
                  >{item.secondary ?? ""}</span
                >
                {#if isActive && !isWritten}
                  <Kbd size="sm" shortcut="Tab" aria-hidden="true" />
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>
      {#if detail}
        <div id="{id}-detail" class:bx--code-hint__detail={true}>
          {#if detail.code}
            <!-- eslint-disable svelte/no-index-key -- the same token may repeat -->
            <code class:bx--code-hint__code={true}
              >{#each tokens as token, i (i)}{#if token.type}<span
                    class="tok-{token.type}">{token.text}</span
                  >{:else}{token.text}{/if}{/each}</code
            >
            <!-- eslint-enable svelte/no-index-key -->
          {/if}
          {#if detail.description}
            <p dir="auto">{detail.description}</p>
          {/if}
        </div>
      {/if}
    </div>
  </FloatingPortal>
{/if}
