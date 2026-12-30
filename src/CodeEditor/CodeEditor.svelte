<script>
  /**
   * @typedef {{ type: string | null; text: string }} CodeEditorToken
   * @typedef {{ line: number; column: number }} CodeEditorPosition - Both from 1
   * @typedef {object} CodeEditorProblem
   * @property {number} line - From 1
   * @property {number} [column] - Where it starts, from 1. Defaults to the first letter of the line
   * @property {number} [endColumn] - The column after its last letter. Defaults to the end of the line
   * @property {string} text - What is wrong, in a few words
   * @property {{ text: string; value?: string }} [fix] - The text of a button that fixes it, and what then replaces the marked code
   */

  /**
   * @event fix - Runs before a fix replaces the marked code. `preventDefault()` leaves the code as it is
   * @type {object}
   * @property {CodeEditorProblem} problem
   */

  /** @restProps {textarea} */

  /**
   * Specify the code. Follows the field when the owning form resets.
   * @type {null | string}
   * @bindable writable
   */
  export let value = "";

  /** Specify the accessible name of the field, such as the name of the file */
  export let labelText = "Code";

  /**
   * Specify a function that returns the tokens of the code, such as `tokenize`
   * from `carbon-components-svelte/syntax`, to color it. Load `css/syntax.css`
   * and `css/syntax-tokens.css` for the colors.
   * @type {undefined | ((code: string, language: string) => ReadonlyArray<CodeEditorToken> | undefined)}
   */
  export let highlight = undefined;

  /** Specify the language that `highlight` gets, such as `"ts"` */
  export let language = "";

  /**
   * Specify what is wrong in the code. A line shows its first problem.
   * @type {ReadonlyArray<CodeEditorProblem>}
   */
  export let problems = [];

  /**
   * Specify the height as a CSS length. Use `"100%"` to fill a parent that has
   * a height, and `"auto"` to be as high as the code.
   */
  export let height = "24rem";

  /** Set to `true` to show the code without letting the reader change it */
  export let readonly = false;

  /**
   * Set to `true` on a page that is an editor, so that Tab indents and
   * Shift+Tab outdents. Escape, then Tab, leaves the field. Otherwise Tab moves
   * on, as in any other field.
   */
  export let indentWithTab = false;

  /**
   * Specify what one level of indent is made of.
   * @type {"spaces" | "tabs"}
   */
  export let indent = "spaces";

  /** Specify how many columns one level of indent has, and a tab */
  export let tabSize = 2;

  /**
   * Specify the line below the code that says how to leave it when
   * `indentWithTab` is `true`. Set it to `""` if the page says so elsewhere.
   */
  export let leaveText = "Press Escape, then Tab, to leave";

  /** Specify what screen readers say once Escape lets Tab leave */
  export let leaveDescription = "Tab now leaves the field";

  /** @type {(line: number) => string} */
  const defaultLineDescription = (line) => `Line ${line}`;

  /**
   * Specify what screen readers say before the text of a problem.
   * @type {(line: number) => string}
   */
  export let lineDescription = defaultLineDescription;

  /**
   * Where the caret is, or `undefined` before the first focus.
   * @type {CodeEditorPosition | undefined}
   * @bindable readonly
   */
  export let caret = undefined;

  /**
   * Specify a name for the field in a form.
   * @type {string | undefined}
   */
  export let name = undefined;

  /** Set an id for the textarea element */
  export let id = useId("code-editor");

  /**
   * Obtain a reference to the textarea element.
   * @type {null | HTMLTextAreaElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Put the caret at a place in the code and bring it into view.
   * @type {(line: number, column?: number) => void}
   */
  export function goTo(line, column = 1) {
    if (!ref) return;
    const offset = offsetAt(lines, line, column);
    followsCaret = true;
    ref.focus({ preventScroll: true });
    ref.setSelectionRange(offset, offset);
    readCaret();
    follow();
  }

  import { createEventDispatcher, onMount } from "svelte";
  import Tag from "../Tag/Tag.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { createTextMeasure } from "../utils/clamp-middle.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { formReset } from "../utils/form-reset.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { createColors, linesInView, toSegments } from "./code-rows.js";
  import {
    columnsOf,
    indentEdit,
    newLineEdit,
    offsetAt,
    positionAt,
    toLines,
  } from "./code-text.js";

  /** Until typing pauses, a problem can come and go with each key. */
  const PROBLEM_DELAY = 500;
  /** Characters that stay in view beside the caret. */
  const CARET_ROOM = 3;
  const FIRST_LETTER = /\S|$/;
  const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta"]);

  const dispatch = createEventDispatcher();
  const colorLines = createColors();
  const announcer = createAnnouncerChannel(() => ref);

  /** @type {null | HTMLDivElement} */
  let scroller = null;
  let focused = false;
  let tabLeaves = false;
  /** Not while the pointer selects. */
  let followsCaret = false;
  /**
   * The message over the end of the caret's line.
   * @type {null | HTMLElement}
   */
  let cover = null;
  let isOwnEdit = false;

  // What the server draws, until the field has been measured.
  let lineHeight = 20;
  let viewHeight = 480;
  let scrollTop = 0;

  $: lines = toLines(value ?? "");
  $: [from, to] = linesInView(lines.length, scrollTop, viewHeight, lineHeight);
  $: colors = colorLines(lines, highlight, language, from, to);
  $: ranges = problems.flatMap((problem) => toRange(problem, lines));
  $: problemOf = new Map([...ranges].reverse().map((r) => [r.line, r]));
  $: columns = widest(lines, tabSize, ranges);
  $: digits = Math.max(2, String(lines.length).length);

  $: indents = indentWithTab && !readonly;
  $: leaveId = `leave-${id}`;
  $: showsLeave = indents && leaveText !== "";

  $: activeLine = focused ? caret?.line : undefined;
  $: activeRange = caret && problemOf.get(caret.line);
  $: spokenProblem = focused ? activeRange?.problem.text : undefined;
  $: spokenLine = spokenProblem === undefined ? undefined : caret?.line;
  $: sayProblem(spokenLine, spokenProblem);
  // A narrow field has no room for messages at their lines.
  $: footRange = activeRange ?? ranges[0];

  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);

  /**
   * A problem with its place from 0. None for a line that is gone.
   * @param {CodeEditorProblem} problem
   * @param {ReadonlyArray<string>} lines
   */
  function toRange(problem, lines) {
    const { line, column, endColumn } = problem;
    const text = lines[line - 1];
    if (text === undefined) return [];
    const start = column === undefined ? text.search(FIRST_LETTER) : column - 1;
    const end = endColumn === undefined ? text.length : endColumn - 1;
    return [{ line, start, end, problem }];
  }

  /**
   * The columns of the longest line. The field can't scroll itself, so it is
   * as wide as its text.
   * @param {ReadonlyArray<string>} lines
   * @param {number} tabSize
   * @param {ReturnType<typeof toRange>} ranges
   */
  function widest(lines, tabSize, ranges) {
    let most = 0;
    for (const line of lines) {
      // No line has more columns than all of its characters would as tabs.
      if (line.length * Math.max(2, tabSize) <= most) continue;
      most = Math.max(most, columnsOf(line, tabSize));
    }
    // A message has room after its line.
    for (const { line, problem } of ranges) {
      const message = `${problem.text}${problem.fix?.text ?? ""}`;
      const room = columnsOf(message, tabSize) + 10;
      most = Math.max(most, columnsOf(lines[line - 1], tabSize) + room);
    }
    return most;
  }

  /**
   * @param {number | undefined} _line - Another line says the same words again
   * @param {string | undefined} text
   */
  function sayProblem(_line, text) {
    if (text) announcer.announce(text, { debounce: PROBLEM_DELAY });
  }

  function readCaret() {
    if (!ref) return;
    const isBackward = ref.selectionDirection === "backward";
    const next = positionAt(
      ref.value,
      isBackward ? ref.selectionStart : ref.selectionEnd,
    );
    if (next.line !== caret?.line || next.column !== caret?.column) {
      caret = next;
    }
  }

  // The field is as large as its text, so the browser doesn't scroll to its
  // caret.
  function follow() {
    if (!scroller || !caret) return;
    const { clientHeight } = scroller;
    if (clientHeight === 0) return;
    const top = (caret.line - 1) * lineHeight;
    const bottom = top + 2 * lineHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + clientHeight) {
      scroller.scrollTop = bottom - clientHeight;
    }
    followSideways();
  }

  function followSideways() {
    if (!scroller || !ref || !caret || scroller.clientHeight === 0) return;
    const measure = createTextMeasure(ref);
    const before = (lines[caret.line - 1] ?? "").slice(0, caret.column - 1);
    const columns = columnsOf(before, tabSize);
    // The canvas has no tab stops.
    const left =
      measure(before.replaceAll("\t", "")) +
      measure(" ") *
        (columns - columnsOf(before.replaceAll("\t", ""), tabSize));
    const room = measure(" ") * CARET_ROOM;
    const width =
      scroller.clientWidth - ref.offsetLeft - (cover?.offsetWidth ?? 0);
    if (left < scroller.scrollLeft + room) {
      scroller.scrollLeft = left - width / 4;
    } else if (left > scroller.scrollLeft + width - room) {
      scroller.scrollLeft = left - width * 0.75;
    }
  }

  /**
   * The message of the caret's line, also one that comes while typing.
   * @param {HTMLElement} node
   * @param {string | undefined} text - None on another line
   */
  function covers(node, text) {
    /** @type {string | undefined} */
    let covered;
    /** @param {string | undefined} next */
    function update(next) {
      if (next === covered) return;
      covered = next;
      if (next !== undefined) {
        cover = node;
        if (followsCaret) followSideways();
      } else if (cover === node) cover = null;
    }
    update(text);
    return { update, destroy: () => update(undefined) };
  }

  /** @param {import("./code-text.js").CodeEdit} edit */
  function applyEdit(edit) {
    if (!ref) return;
    const field = ref;
    const { from, to, insert, start, end } = edit;
    const expected =
      field.value.slice(0, from) + insert + field.value.slice(to);
    isOwnEdit = true;
    field.setSelectionRange(from, to);
    // The only edit that the browser can undo.
    document.execCommand?.(insert ? "insertText" : "delete", false, insert);
    if (field.value !== expected) {
      field.setRangeText(insert, from, to, "end");
      field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    isOwnEdit = false;
    const select = () => field.setSelectionRange(start, end);
    select();
    readCaret();
    // Svelte 3 and 4 write the value back, which moves the caret to the end.
    queueMicrotask(() => {
      if (field.selectionStart !== start || field.selectionEnd !== end) {
        select();
      }
      follow();
    });
  }

  /** @param {typeof ranges[number]} range */
  function applyFix({ line, start, end, problem }) {
    const goesOn = dispatch("fix", { problem }, { cancelable: true });
    const insert = problem.fix?.value;
    if (!goesOn || insert === undefined || !ref) return;
    const from = offsetAt(lines, line, start + 1);
    const caret = from + insert.length;
    ref.focus({ preventScroll: true });
    applyEdit({
      from,
      to: offsetAt(lines, line, end + 1),
      insert,
      start: caret,
      end: caret,
    });
  }

  function handleInput() {
    if (!ref) return;
    value = ref.value;
    lines = toLines(value);
    readCaret();
    if (!isOwnEdit) follow();
  }

  function handleSelectionChange() {
    if (document.activeElement !== ref) return;
    readCaret();
    if (followsCaret) follow();
  }

  function handleFocus() {
    focused = true;
    readCaret();
  }

  function handleBlur() {
    focused = false;
    tabLeaves = false;
  }

  function handlePointerDown() {
    followsCaret = false;
    tabLeaves = false;
  }

  /** @param {InputEvent} event */
  function handleBeforeInput(event) {
    if (!ref || readonly || isOwnEdit || event.isComposing) return;
    if (
      event.inputType !== "insertLineBreak" &&
      event.inputType !== "insertParagraph"
    ) {
      return;
    }
    event.preventDefault();
    const { selectionStart, selectionEnd } = ref;
    applyEdit(
      newLineEdit(ref.value, selectionStart, selectionEnd, { indent, tabSize }),
    );
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!ref || event.defaultPrevented || isImeComposition(event)) return;
    followsCaret = true;
    if (event.key === "Escape") {
      if (!indents || tabLeaves) return;
      // A modal around the field closes with the next one.
      event.stopPropagation();
      tabLeaves = true;
      announcer.announce(leaveDescription);
    } else if (event.key === "Tab") {
      if (!indents || tabLeaves) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      const { selectionStart, selectionEnd } = ref;
      const edit = indentEdit(
        ref.value,
        selectionStart,
        selectionEnd,
        { indent, tabSize },
        event.shiftKey,
      );
      if (edit) applyEdit(edit);
    } else if (!MODIFIERS.has(event.key)) {
      tabLeaves = false;
    }
  }

  function measure() {
    if (!scroller || !ref) return;
    const height = Number.parseFloat(getComputedStyle(ref).lineHeight);
    if (height > 0) lineHeight = height;
    if (scroller.clientHeight > 0) viewHeight = scroller.clientHeight;
  }

  onMount(() => {
    const disconnect = announcer.connect();
    const stopObserving = scroller && observeResize(scroller, measure);
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      disconnect();
      stopObserving?.();
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  });
</script>

<div
  class:bx--code-editor={true}
  class:bx--code-editor--readonly={readonly}
  class={rootClass ?? ""}
  style={rootStyle}
  style:height
>
  <div
    bind:this={scroller}
    class:bx--code-editor__scroller={true}
    dir="ltr"
    style:--ccs-code-editor-digits={digits}
    style:tab-size={tabSize}
    on:scroll={(event) => (scrollTop = event.currentTarget.scrollTop)}
  >
    <div
      class:bx--code-editor__sheet={true}
      style:--ccs-code-editor-lines={lines.length}
      style:--ccs-code-editor-columns={columns}
    >
      {#if activeLine}
        <div
          class:bx--code-editor__active={true}
          style:--ccs-code-editor-line={activeLine - 1}
        ></div>
      {/if}
      <textarea
        bind:this={ref}
        bind:value
        use:formReset={() => {
          if (ref) value = ref.value;
        }}
        class:bx--code-editor__field={true}
        aria-label={labelText}
        aria-invalid={ranges.length > 0 ? "true" : undefined}
        autocapitalize="off"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
        wrap="off"
        {id}
        {name}
        {readonly}
        {...controlProps}
        aria-describedby={joinDescribedBy(
          showsLeave && leaveId,
          controlProps["aria-describedby"],
        )}
        on:change
        on:input
        on:input={handleInput}
        on:beforeinput
        on:beforeinput={handleBeforeInput}
        on:keydown
        on:keydown={handleKeydown}
        on:keyup
        on:focus
        on:focus={handleFocus}
        on:blur
        on:blur={handleBlur}
        on:paste
        on:pointerdown={handlePointerDown}></textarea>
      <div
        class:bx--code-editor__lines={true}
        style:--ccs-code-editor-line={from}
      >
        {#each lines.slice(from, to) as text, i (from + i)}
          {@const line = from + i + 1}
          {@const range = problemOf.get(line)}
          <div
            class:bx--code-editor__line={true}
            class:bx--code-editor__line--active={line === activeLine}
            class:bx--code-editor__line--problem={range}
          >
            <span class:bx--code-editor__number={true} aria-hidden="true"
              >{line}</span
            >
            <span class:bx--code-editor__text={true} aria-hidden="true"
              >{#each toSegments( text, colors[i], ranges.flatMap( (r) => (r.line === line ? [[r.start, r.end]] : []) ) ) as segment (segment.start)}{#if segment.type || segment.marked}<span
                    class={segment.type ? `tok-${segment.type}` : undefined}
                    class:bx--code-editor__mark={segment.marked}
                    >{segment.text}</span
                  >{:else}{segment.text}{/if}{/each}</span
            >
            {#if range}
              <span
                class:bx--code-editor__message={true}
                use:covers={line === activeLine
                  ? range.problem.text
                  : undefined}
              >
                <span class:bx--visually-hidden={true}
                  >{lineDescription(line)}</span
                >
                <Tag size="sm" type="red" maxWidth="100%"
                  >{range.problem.text}</Tag
                >
                {#if range.problem.fix && !readonly}
                  <button
                    type="button"
                    class:bx--code-editor__fix={true}
                    on:click={() => applyFix(range)}
                    >{range.problem.fix.text}</button
                  >
                {/if}
              </span>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  </div>
  {#if footRange}
    <div class:bx--code-editor__foot={true}>
      <button
        type="button"
        class:bx--code-editor__fix={true}
        on:click={() => goTo(footRange.line, footRange.start + 1)}
        >{lineDescription(footRange.line)}</button
      >
      <span>{footRange.problem.text}</span>
      {#if footRange.problem.fix && !readonly}
        <button
          type="button"
          class:bx--code-editor__fix={true}
          on:click={() => applyFix(footRange)}
          >{footRange.problem.fix.text}</button
        >
      {/if}
    </div>
  {/if}
  {#if showsLeave}
    <div id={leaveId} class:bx--code-editor__leave={true}>{leaveText}</div>
  {/if}
</div>
