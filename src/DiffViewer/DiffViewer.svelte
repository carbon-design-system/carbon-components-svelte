<script>
  /**
   * @typedef {"new" | "deleted" | "renamed"} DiffViewerStatus
   * @typedef {{ kind: "binary" } | { kind: "lineEndings"; from: "LF" | "CRLF"; to: "LF" | "CRLF" } | { kind: "finalNewline"; added: boolean }} DiffViewerNote
   * @typedef {{ type: string | null; text: string }} DiffViewerToken
   * @typedef {object} DiffViewerDetail
   * @property {"old" | "new"} side - The text the line is in
   * @property {number} number - The number of the line in that text
   * @property {string | number} [id] - Keeps what the reader typed with its item when others come or go
   */

  /**
   * @template {DiffViewerDetail} [Item=DiffViewerDetail]
   */

  /**
   * @slot {{}} actions - Controls at the end of the header, such as a "Viewed" checkbox
   * @slot {{ item: Item }} details - What stands below the line of an item of `details`, such as a comment or a form
   * @restProps {div}
   */

  /**
   * Specify the text before the change. Leave it out for a new file.
   * @type {string | undefined}
   */
  export let oldText = undefined;

  /**
   * Specify the text after the change. Leave it out for a deleted file.
   * @type {string | undefined}
   */
  export let newText = undefined;

  /** Specify the name of the file. It names the diff for screen readers too. */
  export let fileName = "";

  /**
   * Specify the name before the change, for a file that was renamed.
   * @type {string | undefined}
   */
  export let previousFileName = undefined;

  /** Specify the accessible name of a diff without a `fileName` */
  export let labelText = "Changes";

  /**
   * Specify the level of the heading with the file's name. Defaults to one
   * below the enclosing `Section`, otherwise to 3.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /**
   * Specify what else changed, after the file's name, such as "Executable"
   * or the sizes of a binary file.
   * @type {string | undefined}
   */
  export let note = undefined;

  /**
   * Specify a function that returns the tokens of each text, such as
   * `tokenize` from `carbon-components-svelte/syntax`, to color the code.
   * Load `css/syntax.css` and `css/syntax-tokens.css` for the colors.
   * @type {undefined | ((code: string, language: string) => ReadonlyArray<DiffViewerToken> | undefined)}
   */
  export let highlight = undefined;

  /** Specify the language that `highlight` gets, such as `"ts"` */
  export let language = "";

  /**
   * Specify how many unchanged lines to show before and after a change. The
   * others are folded. Set it to `Infinity` to show the whole file.
   */
  export let contextLines = 3;

  /**
   * Set to `true` to wrap long lines. Otherwise the lines scroll sideways.
   * In a narrow diff they always wrap.
   */
  export let wrapText = false;

  /**
   * Set to `true` to show the text before the change on the left and the text
   * after it on the right, where the diff is at least 1056px wide. Long lines
   * then wrap. A new or a deleted file stays in one column.
   */
  export let sideBySide = false;

  /**
   * Specify how high the lines get before they scroll, as a CSS length or a
   * number of pixels. Above 1,000 lines, only those near the ones in view are
   * in the page then, so set it for a long diff.
   * @type {number | string | undefined}
   */
  export let maxHeight = undefined;

  /**
   * Specify what has a place below a line, for the `details` slot: an object
   * of your own, such as a comment, with the `side` and the `number` of its
   * line. Such a line is never folded.
   * @type {ReadonlyArray<Item>}
   */
  export let details = [];

  /** @type {(status: DiffViewerStatus) => string} */
  const defaultStatusText = (status) =>
    ({ new: "New", deleted: "Deleted", renamed: "Renamed" })[status];

  /**
   * Specify the word for what happened to the file.
   * @type {(status: DiffViewerStatus) => string}
   */
  export let statusText = defaultStatusText;

  /** @type {(note: DiffViewerNote) => string} */
  const defaultNoteText = (note) => {
    if (note.kind === "binary") return "Binary file";
    if (note.kind === "lineEndings") {
      return `Line endings, ${note.from} → ${note.to}`;
    }
    return note.added ? "Final newline added" : "Final newline removed";
  };

  /**
   * Specify the text for a change that isn't in the lines.
   * @type {(note: DiffViewerNote) => string}
   */
  export let noteText = defaultNoteText;

  /**
   * Specify what screen readers hear in place of the counts, such as
   * "+4 −2". Defaults to "4 added, 2 removed".
   * `locale` is the one of `setLocaleContext`.
   * @type {undefined | ((added: number, removed: number, locale?: string) => string)}
   */
  export let countText = undefined;

  /** @type {(count: number, locale?: string) => string} */
  const defaultFoldText = (count, locale) =>
    `${count.toLocaleString(locale)} unchanged lines`;

  /**
   * Specify the text of the button that shows folded lines.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let foldText = defaultFoldText;

  /** @type {(change: "added" | "removed", number: number) => string} */
  const defaultLineDescription = (change, number) =>
    `${change === "added" ? "Added" : "Removed"} line ${number}`;

  /**
   * Specify what screen readers say before a line that was added or removed.
   * @type {(change: "added" | "removed", number: number) => string}
   */
  export let lineDescription = defaultLineDescription;

  /**
   * Specify what screen readers hear as the name of what stands below a line.
   * Defaults to the `lineDescription` of a changed line, otherwise to
   * "Line 21", or "Old line 18" for the side before the change.
   * @type {undefined | ((item: Item, change: "added" | "removed" | undefined) => string)}
   */
  export let detailsLabel = undefined;

  /** Specify the description of the button to the previous change */
  export let previousText = "Previous change";

  /** Specify the description of the button to the next change */
  export let nextText = "Next change";

  /** Specify the text for two texts that are equal */
  export let emptyText = "No changes";

  import { getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import ChangeCount from "../ChangeCount/ChangeCount.svelte";
  import Tag from "../Tag/Tag.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinRowExpand from "../icons/RowExpand.svelte";
  import { toCssLength } from "../utils/css-length.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { scrollBelow, uncoverFocus } from "../utils/scroll-below.js";
  import { stickyContainer } from "../utils/sticky-stack.js";
  import { sticky } from "../utils/sticky.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { findLongest, layOutGroups } from "./cut-groups.js";
  import {
    buildDiff,
    foldRows,
    groupRows,
    MAX_GRID_ROWS,
    placeDetails,
    tokenizeLines,
    toSegments,
  } from "./diff-rows.js";
  import { createDiffWindow } from "./diff-window.js";
  import { selectSide } from "./select-side.js";

  const localeContext = getLocaleContext();
  const {
    ArrowDown = BuiltinArrowDown,
    ArrowUp = BuiltinArrowUp,
    RowExpand = BuiltinRowExpand,
  } = getIconContext();

  /** @type {Record<DiffViewerStatus, "green" | "red" | "gray">} */
  const STATUS_TAGS = { new: "green", deleted: "red", renamed: "gray" };
  const SIGNS = { added: "+", removed: "−" };

  const nameId = useId("diff-viewer");

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  /** @type {null | HTMLElement} */
  let linesRef = null;

  /** @type {null | HTMLElement} */
  let headerRef = null;

  /** @type {null | HTMLElement} */
  let scrollerRef = null;

  /** The row of the change that was gone to last. */
  let lastStart = -1;

  /** Pixels below the first line of a change that are in view too. */
  const ROOM_BELOW = 60;

  /** A diff with more lines draws those near the ones in view. */
  const MAX_DRAWN_LINES = 1_000;

  let wasLong = false;
  let isGrid = false;
  let wraps = true;

  /** @type {import("./cut-groups.js").DrawnGroup<Item>[]} */
  let drawn = [];

  const view = createDiffWindow({
    redraw: () => {
      drawn = view.draw(groups, layout);
    },
    onModeChange: (nextIsGrid, nextWraps) => {
      isGrid = nextIsGrid;
      wraps = nextWraps;
    },
  });

  onMount(() => () => view.attach(null, null));

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3)
  }`;

  $: diff = buildDiff(oldText, newText);
  $: isWhole = (oldText === undefined) !== (newText === undefined);
  $: folder = fileName.slice(0, fileName.lastIndexOf("/") + 1);
  $: isRenamed = !!previousFileName && previousFileName !== fileName;
  $: status = getStatus(oldText, newText, isRenamed);
  $: notes = [
    ...new Set([...(note ? [note] : []), ...diff.notes.map(noteText)]),
  ];
  $: hasChanges = diff.added + diff.removed > 0;
  $: isEmpty = !hasChanges && !status && notes.length === 0;

  $: starts = diff.rows
    .filter(({ change }, i) => change && !diff.rows[i - 1]?.change)
    .map(({ index }) => index);
  $: opened = closeFolds(oldText, newText);
  $: placed = placeDetails(diff.rows, $$slots.details ? details : []);
  $: rows = hasChanges
    ? foldRows(diff.rows, contextLines, opened, placed.keys())
    : [];
  $: isSplit = sideBySide && !isWhole && diff.longest <= MAX_GRID_ROWS;
  $: groups = groupRows(rows, isSplit, placed);
  $: shownLines = rows.filter((row) => "change" in row);
  $: isLong = staysLong(shownLines.length, maxHeight, opened);
  $: layout = isLong ? layOutGroups(groups, isGrid) : undefined;
  $: drawn = view.draw(groups, layout);
  $: longestText = layout && !wraps ? findLongest(shownLines) : undefined;
  $: allLines = layout ? () => linesOf(groups) : undefined;
  $: settleAfter(drawn, maxHeight);
  $: keepFocus(details);
  $: oldTokens = tokenizeLines(oldText, highlight, language);
  $: newTokens = tokenizeLines(newText, highlight, language);

  /**
   * @param {string | undefined} oldText
   * @param {string | undefined} newText
   * @param {boolean} isRenamed
   * @returns {DiffViewerStatus | undefined}
   */
  function getStatus(oldText, newText, isRenamed) {
    if (oldText === undefined && newText !== undefined) return "new";
    if (oldText !== undefined && newText === undefined) return "deleted";
    return isRenamed ? "renamed" : undefined;
  }

  /**
   * Other texts have other folds.
   * @param {unknown[]} _texts
   * @returns {[from: number, to: number][]}
   */
  function closeFolds(..._texts) {
    lastStart = -1;
    wasLong = false;
    view.reset();
    return [];
  }

  /**
   * A diff that got long by a fold that was opened stays so.
   * @param {number} count
   * @param {number | string | undefined} maxHeight
   * @param {unknown} _opened
   */
  function staysLong(count, maxHeight, _opened) {
    wasLong = !!maxHeight && (wasLong || count > MAX_DRAWN_LINES);
    return wasLong;
  }

  /** @param {import("./diff-rows.js").DiffGroup<Item>[]} groups */
  const linesOf = (groups) =>
    groups.flatMap(({ parts }) =>
      parts.flatMap((part) => (part.kind === "code" ? part.lines : [])),
    );

  /**
   * @param {unknown} _drawn
   * @param {number | string | undefined} maxHeight
   */
  async function settleAfter(_drawn, maxHeight) {
    await tick();
    view.attach(maxHeight ? scrollerRef : null, linesRef);
    view.settle();
  }

  /** @param {number} index */
  function findLine(index) {
    const line = linesRef?.querySelector(`[data-line="${index}"]`);
    return line instanceof HTMLElement ? line : undefined;
  }

  /**
   * @param {number} index
   * @param {FocusOptions} [options]
   */
  async function focusLine(index, options) {
    if (layout && !findLine(index)) {
      view.aimAt(index);
      await tick();
      view.settle();
    }
    const line = findLine(index);
    if (!line) return;
    line.tabIndex = -1;
    line.focus(options);
  }

  /**
   * The row with the focus, or the one above it.
   * @returns {number}
   */
  function focusedRow() {
    const held = document.activeElement?.closest("[data-line], [data-below]");
    if (!(held instanceof HTMLElement) || !linesRef?.contains(held)) {
      return lastStart;
    }
    return Number(held.dataset.line ?? held.dataset.below);
  }

  /**
   * To the previous or the next change, and around at the ends.
   * @param {1 | -1} step
   */
  async function go(step) {
    const from = focusedRow();
    const ordered = step > 0 ? starts : [...starts].reverse();
    const next =
      ordered.find((start) => (start - from) * step > 0) ?? ordered[0];
    if (next === undefined) return;
    lastStart = next;
    await focusLine(next, { preventScroll: true });
    const line = findLine(next);
    if (!line || !headerRef) return;
    if (maxHeight && scrollerRef) {
      const top = view.topOf(line);
      const { clientHeight, scrollHeight, scrollTop } = scrollerRef;
      const room = clientHeight - line.offsetHeight;
      const bottom = top + line.offsetHeight + ROOM_BELOW;
      if (
        top < scrollTop ||
        Math.min(bottom, scrollHeight) > scrollTop + clientHeight
      ) {
        scrollerRef.scrollTop = top - room / 2;
      }
      if (!isInView(line)) scrollBelow(headerRef, scrollerRef, "nearest");
    }
    if (!isInView(line)) scrollBelow(headerRef, line, "center");
  }

  /**
   * Whether the window shows a line, and the ones right below it.
   * @param {HTMLElement} line
   */
  function isInView(line) {
    if (!headerRef || !scrollerRef) return true;
    const { top, bottom } = line.getBoundingClientRect();
    const last = scrollerRef.getBoundingClientRect().bottom;
    const scroller = stickyContainer(headerRef);
    const end =
      scroller === document.documentElement
        ? window.innerHeight
        : Math.min(scroller.getBoundingClientRect().bottom, window.innerHeight);
    return (
      top >= headerRef.getBoundingClientRect().bottom &&
      Math.min(bottom + ROOM_BELOW, Math.max(bottom, last)) <= end
    );
  }

  /** @param {FocusEvent} event */
  function handleFocusin({ target }) {
    if (!headerRef || !(target instanceof Element)) return;
    // `go` and `openFold` place a line themselves.
    if (target.hasAttribute("data-line")) return;
    uncoverFocus(headerRef, target);
    // Tab finds the folds around this one, which may not be in the page yet.
    if (layout) drawn = view.draw(groups, layout);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key !== "F7" || starts.length === 0) return;
    event.preventDefault();
    go(event.shiftKey ? -1 : 1);
  }

  /** @param {import("./diff-rows.js").DiffFold} fold */
  async function openFold({ index, rows }) {
    opened = [...opened, [index, index + rows.length]];
    await tick();
    // The button is gone, so the focus moves to the first line it showed.
    focusLine(index, { preventScroll: true });
  }

  /**
   * When an item goes with the focus in it, the line above it gets the focus.
   * @param {ReadonlyArray<Item>} _details
   */
  async function keepFocus(_details) {
    if (!linesRef) return;
    const held = document.activeElement?.closest(".bx--diff-viewer__detail");
    if (!(held instanceof HTMLElement) || !linesRef.contains(held)) return;
    await tick();
    if (held.isConnected || document.activeElement !== document.body) return;
    focusLine(Number(held.dataset.below));
  }

  /**
   * @param {Item} item
   * @param {"added" | "removed" | undefined} change
   * @param {typeof defaultLineDescription} describe
   */
  function labelOf(item, change, describe) {
    if (change) return describe(change, item.number);
    return item.side === "old"
      ? `Old line ${item.number}`
      : `Line ${item.number}`;
  }

  /**
   * @param {number | undefined} number
   * @param {number} digits
   */
  const pad = (number, digits) => String(number ?? "").padStart(digits);

  /**
   * @param {import("./diff-rows.js").DiffLine} line
   * @param {import("./diff-rows.js").DiffToken[][]} oldTokens
   * @param {import("./diff-rows.js").DiffToken[][]} newTokens
   */
  function segmentsOf({ row, isTwin }, oldTokens, newTokens) {
    const tokens =
      isTwin || row.number === undefined
        ? oldTokens[(row.previousNumber ?? 0) - 1]
        : newTokens[row.number - 1];
    return toSegments(row, tokens);
  }
</script>

<div
  class:bx--diff-viewer={true}
  class:bx--diff-viewer--wrap={wrapText}
  {...$$restProps}
  on:keydown={handleKeydown}
>
  {#if fileName || status || notes.length > 0 || hasChanges || $$slots.actions}
    <div
      bind:this={headerRef}
      use:sticky={{ offset: "stack", covers: false }}
      class:bx--diff-viewer__header={true}
      class:bx--diff-viewer__header--sticky={true}
    >
      {#if fileName}
        <svelte:element
          this={headingTag}
          id={nameId}
          class:bx--diff-viewer__name={true}
        >
          <bdi dir="ltr"
            >{#if isRenamed}<span class:bx--diff-viewer__folder={true}
                >{previousFileName} →</span
              >{" "}{/if}{#if folder}<span class:bx--diff-viewer__folder={true}
                >{folder}</span
              >{/if}{fileName.slice(folder.length)}</bdi
          >
        </svelte:element>
      {/if}
      {#if status}
        <Tag size="sm" type={STATUS_TAGS[status]}>{statusText(status)}</Tag>
      {/if}
      {#if hasChanges}
        <ChangeCount added={diff.added} removed={diff.removed} {countText} />
      {/if}
      {#each notes as text (text)}
        <span class:bx--diff-viewer__note={true}>{text}</span>
      {/each}
      {#if $$slots.actions || starts.length > 1}
        <div class:bx--diff-viewer__actions={true}>
          {#if starts.length > 1}
            <div class:bx--diff-viewer__steps={true}>
              <Button
                kind="ghost"
                size="small"
                icon={ArrowUp}
                iconDescription={previousText}
                tooltipAlignment="end"
                on:click={() => go(-1)}
              />
              <Button
                kind="ghost"
                size="small"
                icon={ArrowDown}
                iconDescription={nextText}
                tooltipAlignment="end"
                on:click={() => go(1)}
              />
            </div>
          {/if}
          <slot name="actions" />
        </div>
      {/if}
    </div>
  {/if}
  {#if isEmpty}
    <p class:bx--diff-viewer__empty={true}>{emptyText}</p>
  {/if}
  {#if hasChanges}
    <div class:bx--diff-viewer__body={true}>
      <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
      <div
        class:bx--diff-viewer__scroller={true}
        role="region"
        aria-label={fileName ? undefined : labelText}
        aria-labelledby={fileName ? nameId : undefined}
        tabindex="0"
        bind:this={scrollerRef}
        class:bx--diff-viewer__scroller--both={!!maxHeight}
        style:max-block-size={toCssLength(maxHeight)}
        style:overflow-anchor={layout ? "none" : undefined}
        on:scroll={view.handleScroll}
      >
        <div
          bind:this={linesRef}
          use:selectSide={allLines}
          on:focusin={handleFocusin}
          class:bx--diff-viewer__lines={true}
          class:bx--diff-viewer__lines--whole={isWhole}
          class:bx--diff-viewer__lines--split={isSplit}
          style:--ccs-diff-viewer-digits={diff.digits}
          data-longest={longestText}
        >
          {#each drawn as group (group.index)}
            <div
              class:bx--diff-viewer__group={true}
              style:block-size={toCssLength(group.height)}
            >
              {#each group.parts as part (part.key)}
                {#if part.kind === "space"}
                  <div
                    class:bx--diff-viewer__space={true}
                    style:block-size={toCssLength(part.height)}
                    style:grid-row={part.place}
                  ></div>
                {:else if part.kind === "fold"}
                  <button
                    type="button"
                    data-key={part.unit}
                    dir="ltr"
                    class:bx--diff-viewer__fold={true}
                    class:bx--diff-viewer__fold--below-details={part.isBelowDetails}
                    on:click={() => openFold(part.fold)}
                  >
                    <RowExpand />
                    <span dir="auto"
                      >{foldText(
                        part.fold.rows.length,
                        $localeContext.locale,
                      )}</span
                    >
                    {#if part.fold.scope}
                      <span
                        use:titleWhenTruncated
                        class:bx--diff-viewer__scope={true}
                        >{part.fold.scope}</span
                      >
                    {/if}
                  </button>
                {:else if part.kind === "code"}
                  <pre
                    dir="ltr"
                    class:bx--code-lines={true}
                    class:bx--diff-viewer__code={true}><code
                      >{#each part.lines as line (line.key)}{#if line.row}{@const row =
                        line.row}<span
                        class:bx--code-line={true}
                        class:bx--code-line--added={!isWhole &&
                          row.change === "added"}
                        class:bx--code-line--removed={!isWhole &&
                          row.change === "removed"}
                        class:bx--diff-viewer__twin={line.isTwin}
                        style:--ccs-code-line-indent={row.indent || undefined}
                        style:grid-row={line.place}
                        aria-hidden={line.isTwin || undefined}
                        data-line={line.isTwin ? undefined : row.index}
                        data-key={line.isTwin ? undefined : line.unit}
                        data-previous={isWhole
                          ? undefined
                          : `${pad(row.previousNumber, diff.digits)}  `}
                        data-gutter={isWhole
                          ? pad(row.number ?? row.previousNumber, diff.digits)
                          : `${pad(row.number, diff.digits)}  ${row.change ? SIGNS[row.change] : " "}`}
                        >{#if row.change && !isWhole}<span
                          class:bx--visually-hidden={true}
                          class:bx--diff-viewer__change={true}
                          dir="auto"
                          >{lineDescription(
                            row.change,
                            row.number ?? row.previousNumber ?? 0,
                          )}{" "}</span
                        >{/if}{#each segmentsOf(line, oldTokens, newTokens) as segment (segment.start)}{#if segment.type || segment.changed || segment.indent || segment.head}<span
                          class={segment.type
                            ? `tok-${segment.type}`
                            : undefined}
                          class:bx--code-line__change={segment.changed}
                          class:bx--code-line__indent={segment.indent}
                          class:bx--code-line__head={segment.head}
                          >{segment.text}</span
                        >{:else}{segment.text}{/if}{/each}{#if isSplit && !row.text.trim()}<br
                          class:bx--diff-viewer__blank={true}
                        />{/if}</span
                      >{#if !line.isTwin}{"\n"}{/if}{:else}<span
                        class:bx--diff-viewer__space={true}
                        style:block-size={toCssLength(line.height)}
                      ></span>{"\n"}{/if}{/each}</code
                    ></pre>
                {:else}
                  <div
                    class:bx--diff-viewer__details={true}
                    class:bx--diff-viewer__details--old={part.side === "old"}
                    class:bx--diff-viewer__details--first={part.isFirst}
                    style:grid-row={part.place}
                    data-key={part.unit}
                  >
                    {#each part.items as { key, item } (key)}
                      <div
                        role="group"
                        aria-label={detailsLabel
                          ? detailsLabel(item, part.row.change)
                          : labelOf(item, part.row.change, lineDescription)}
                        class:bx--diff-viewer__detail={true}
                        data-below={part.row.index}
                      >
                        <slot name="details" {item} />
                      </div>
                    {/each}
                  </div>
                {/if}
              {/each}
            </div>
          {/each}
        </div>
      </div>
      <!-- The lines cover a ring on the scroller itself. -->
      <span class:bx--diff-viewer__focus={true}></span>
    </div>
  {/if}
</div>
