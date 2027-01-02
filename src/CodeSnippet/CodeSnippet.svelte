<script>
  import { copyText } from "../utils/copy-text.js";

  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @typedef {object} CodeSnippetFile
   * @property {string} [id] - Unique key that `selectedId` matches. Defaults to `title`
   * @property {string} title - Label of the file's tab, which names the code while it is selected
   * @property {string} code - Text shown and copied while the file is selected
   * @property {string} [highlightLines] - Lines to highlight in this file. Defaults to the `highlightLines` prop
   * @property {number} [lineNumberStart] - Number of this file's first line. Defaults to the `lineNumberStart` prop
   */

  /**
   * @event {null} expand
   * @event {null} collapse
   * @event {null} copy
   * @event {{ id: string; item: CodeSnippetFile }} change
   * @event {{ error: unknown }} copy:error
   * @event {MouseEvent} mouseenter:copy-button
   * @event {MouseEvent} mouseleave:copy-button
   * @slot {{}} preview - Render a live example above the code, on the page background, inside the snippet's border. Only `type="multi"` renders it.
   * @slot {{}} previewActions - Render controls that drive the preview, such as a "Play" button, in a bar above it. The bar renders only with this slot and a `preview`.
   * @restProps {div | button | span} Rest props are spread to the root div (single/multi, except `aria-label`, `aria-labelledby`, and `aria-describedby`, which go on the code container), the copy button (inline), or the span (inline with `hideCopyButton`).
   */

  /**
   * Set the type of code snippet.
   * @type {"single" | "inline" | "multi"}
   */
  export let type = "single";

  /**
   * Set the code snippet text.
   * Alternatively, use the default slot.
   *
   * When `code` is unset, the copy button copies the rendered text of the default slot.
   * @type {string | undefined}
   * @example
   * ```svelte
   * <CodeSnippet>{code}</CodeSnippet>
   * ```
   */
  export let code = undefined;

  /**
   * By default, this component uses `navigator.clipboard.writeText` API to copy text to the user's clipboard,
   * with a `document.execCommand("copy")` fallback. Failures reject so the component can show
   * `errorFeedback` and dispatch `copy:error`.
   *
   * Provide a custom function to override this behavior.
   * @type {(code: string) => void | Promise<void>}
   */
  export let copy = copyText;

  /**
   * Set to `true` to expand a multi-line code snippet (type="multi").
   * @bindable writable
   */
  export let expanded = false;

  /** Set to `true` to hide the copy button */
  export let hideCopyButton = false;

  /** Set to `true` for the disabled variant. */
  export let disabled = false;

  /**
   * Set to `true` to wrap the text.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   */
  export let wrapText = false;

  /**
   * Set to `true` for a single-line or multi-line snippet to fill its
   * container instead of stopping at 48rem.
   */
  export let fullWidth = false;

  /**
   * Specify a title, such as a file name, for a header above the code. It
   * names the code container.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * @type {string | undefined}
   */
  export let title = undefined;

  /**
   * Specify files to show one at a time, chosen from tabs in the header.
   * The copy button copies the selected file's `code`. Takes the place of
   * `code`. Each file's `id`, or its `title` when it has no `id`, must be
   * unique.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * @type {Array<CodeSnippetFile> | undefined}
   */
  export let files = undefined;

  /**
   * Specify the selected file by its `id`, or by its `title` when it has
   * no `id`. Unset, or matching no file, selects the first file.
   * @bindable writable
   * @type {string | undefined}
   */
  export let selectedId = undefined;

  /** Specify the accessible name of the file tab list */
  export let filesDescription = "Files";

  /**
   * Specify the label of the preview. It shows at the start of the bar
   * that holds the `previewActions` slot, and names the preview.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   */
  export let previewLabelText = "Preview";

  /**
   * Set to `true` to number the lines in a gutter. The numbers are drawn by
   * CSS, so they are never selected, copied, or read as part of the code.
   *
   * NOTE: line features (`lineNumbers`, `highlightLines`, `diff`) only work
   * with the `type="multi"` variant and `code` or `files`. They are off when the
   * default slot is used.
   */
  export let lineNumbers = false;

  /**
   * Set the number of the first line, for a snippet that starts partway
   * through a file. `highlightLines` and the description of the lines use
   * the same numbers, with or without `lineNumbers`.
   */
  export let lineNumberStart = 1;

  /**
   * Set the number of the first line in the file before the change, for a
   * `diff`. Removed lines are numbered from it, and the others from
   * `lineNumberStart`. Defaults to `lineNumberStart`.
   *
   * NOTE: this prop only works with `diff`.
   * @type {number | undefined}
   */
  export let previousLineNumberStart = undefined;

  /**
   * Specify the lines to highlight by their numbers, counted from
   * `lineNumberStart`: `"2,4-6"`. In a `diff`, these are the numbers after
   * the change, so removed lines are never highlighted. The description of the highlighted lines is announced with
   * the snippet; see `linesDescription`.
   * @type {string | undefined}
   */
  export let highlightLines = undefined;

  /**
   * Set to `true` to read `code` as a diff body: a line that starts with `+`
   * is added, `-` is removed, and any other first character is context. The
   * first column is drawn in the gutter as a marker and is not part of the
   * rendered text. The words that differ between a removed line and the
   * added line in its place get a stronger tint. Pass the body of a hunk, without `---`, `+++`, or `@@`
   * lines.
   */
  export let diff = false;

  /**
   * Specify what the copy button copies from a `diff` snippet.
   * `"diff"` copies `code` as written, markers included. `"result"` copies
   * the text after the change: removed lines dropped and the marker column
   * taken off.
   *
   * NOTE: this prop only works with `diff`.
   * @type {"diff" | "result"}
   */
  export let diffCopy = "diff";

  /**
   * Specify the description of a kind of line that is announced with the
   * snippet. Called for each of `"highlighted"`, `"added"`, and
   * `"removed"` that has lines, with the lines as `[from, to]` runs.
   * Replace it to translate.
   * @type {(kind: "highlighted" | "added" | "removed", runs: Array<[number, number]>) => string}
   */
  export let linesDescription = defaultLinesDescription;

  /** Set to `true` to display the skeleton state */
  export let skeleton = false;

  /**
   * Specify the ARIA label for the copy button icon.
   * @type {string | undefined}
   */
  export let copyButtonDescription = undefined;

  /**
   * Specify the ARIA label of the copy button (inline variant).
   * When unset, the button is named "Copy", then its code.
   * @type {string | undefined}
   */
  export let copyLabel = undefined;

  /**
   * Specify the ARIA label of the code snippet container (single/multi variants).
   */
  export let codeLabel = "Code snippet";

  /** Specify the feedback text displayed when clicking the snippet */
  export let feedback = "Copied!";

  /** Specify the feedback text displayed when copying fails */
  export let errorFeedback = "Failed to copy";

  /** Set the timeout duration (ms) to display feedback text */
  export let feedbackTimeout = COPY_FEEDBACK_TIMEOUT_MS;

  /**
   * Specify an icon to render on the copy button during the feedback window
   * (e.g. after copying). When unset, the copy icon is always shown.
   *
   * NOTE: this prop does not apply to the `type="inline"` variant.
   * @type {Icon | undefined}
   */
  export let feedbackIcon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify the show less text.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   */
  export let showLessText = "Show less";

  /**
   * Specify the show more text.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   */
  export let showMoreText = "Show more";

  /**
   * Set to `false` to hide the show more/less button.
   *
   * When hidden, overflowing multi-line content scrolls inside the
   * collapsed container instead of being clipped with no affordance.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * @bindable writable
   */
  export let showMoreLess = true;

  /**
   * Specify the maximum number of rows shown when collapsed.
   * Set to `0` for no maximum.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * A row is the code's line height: 1rem (16px by default), or 1.25rem
   * with line features.
   * @type {number}
   */
  export let maxCollapsedNumberOfRows = 15;

  /**
   * Specify the maximum number of rows shown when expanded.
   * Set to `0` for no maximum (default).
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * A row is the code's line height: 1rem (16px by default), or 1.25rem
   * with line features.
   * @type {number}
   */
  export let maxExpandedNumberOfRows = 0;

  /**
   * Specify the minimum number of rows shown when collapsed.
   * Set to `0` for no minimum.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * A row is the code's line height: 1rem (16px by default), or 1.25rem
   * with line features.
   * @type {number}
   */
  export let minCollapsedNumberOfRows = 3;

  /**
   * Specify the minimum number of rows shown when expanded.
   * Set to `0` for no minimum.
   *
   * NOTE: this prop only works with the `type="multi"` variant.
   * A row is the code's line height: 1rem (16px by default), or 1.25rem
   * with line features.
   * @type {number}
   */
  export let minExpandedNumberOfRows = 16;

  /**
   * Set an id for the code element.
   * The header's ids derive from it: the title as `{id}-title`, and each
   * file tab as `{id}-tab-{index}`.
   */
  export let id = useId("code-snippet");

  /**
   * Obtain a reference to the pre HTML element.
   * @bindable readonly
   * @type {null | HTMLPreElement}
   */
  export let ref = null;

  /**
   * Obtain a reference to the underlying copy button element.
   * @type {null | HTMLButtonElement}
   */
  export let copyRef = null;

  /**
   * Set how the "Copied!" feedback tooltip is rendered.
   * By default, it is rendered in a portal so it is never clipped by an
   * `overflow: hidden` container. Set to `false` to use Carbon's inline
   * feedback caret instead.
   * @type {boolean | undefined}
   */
  export let portalTooltip = undefined;

  /**
   * Set the tooltip placement in floating-ui form: the side, then `start`
   * or `end` along it, as Popover's `align` takes. Above and below,
   * `start` and `end` name inline sides, so they swap under `dir="rtl"`.
   * When set, takes precedence over `tooltipPosition` and `tooltipAlignment`.
   * @type {"top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | "left" | "left-start" | "left-end" | "right" | "right-start" | "right-end" | undefined}
   */
  export let tooltipAlign = undefined;

  /**
   * Set the position of the feedback tooltip relative to the copy button.
   * @deprecated use `tooltipAlign`
   * @type {"top" | "right" | "bottom" | "left"}
   */
  export let tooltipPosition = "bottom";

  /**
   * Set the alignment of the feedback tooltip relative to the copy button.
   * @deprecated use `tooltipAlign`
   * @type {"start" | "center" | "end"}
   */
  export let tooltipAlignment = "center";

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import CopyButton from "../CopyButton/CopyButton.svelte";
  import PortalTooltip from "../Portal/PortalTooltip.svelte";
  import { iconTooltipPortalGaps } from "../Portal/icon-tooltip-portal-gaps.js";
  import { observeModalClose } from "../Portal/portal-utils.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import {
    COPY_FEEDBACK_TIMEOUT_MS,
    createCopyFeedbackState,
  } from "../utils/copy-feedback.js";
  import { dismiss } from "../utils/dismiss.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { scrollIntoViewX } from "../utils/horizontal-scroll.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isScrollNearEnd } from "../utils/is-scroll-near-end.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { noop } from "../utils/noop.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { tooltipPlacement } from "../utils/tooltip-align.js";
  import CodeSnippetSkeleton from "./CodeSnippetSkeleton.svelte";
  import {
    buildRows,
    copyDiffText,
    cutHeads,
    defaultLinesDescription,
  } from "./code-lines.js";

  const { ChevronDown = BuiltinChevronDown } = getIconContext();

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();

  // Single/multi: naming and description belong on the `role="textbox"`
  // container, not the root `div`. A consumer `aria-label` wins over
  // `codeLabel`.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));

  const DEFAULT_COPY_TEXT = "Copy";

  // Inline: without a label of its own, the button is named by "Copy" and its
  // code. Hidden text would end up in a selection of the sentence around it.
  $: namedByCode = !copyLabel && !ariaLabel && !ariaLabelledBy;

  // The header: file tabs, or a title. Single and inline snippets have none.
  $: hasFiles = type === "multi" && !!files && files.length > 0;
  $: hasHeader = type === "multi" && (hasFiles || !!title);
  $: activeIndex = hasFiles ? findFileIndex(files, selectedId) : 0;

  // A live example above the code. Read from `$$slots`, so the server
  // renders the frame its final size.
  $: hasPreview = type === "multi" && !!$$slots.preview;
  $: hasPreviewActions = hasPreview && !!$$slots.previewActions;
  $: activeCode = hasFiles ? files?.[activeIndex]?.code : code;

  // The header names the code container, unless the consumer did.
  $: headerLabelledBy =
    !hasHeader || ariaLabelledBy || ariaLabel
      ? undefined
      : hasFiles
        ? `${id}-tab-${activeIndex}`
        : `${id}-title`;

  /** @type {null | HTMLDivElement} */
  let tabListRef = null;

  /**
   * @param {HTMLDivElement} row
   * @param {number} initialIndex
   */
  function revealFileTab(row, initialIndex) {
    let index = initialIndex;

    function reveal() {
      const tab = /** @type {HTMLElement | undefined} */ (row.children[index]);
      scrollIntoViewX(row, tab);
    }

    // Switching direction resets the row's horizontal scroll position.
    const observer = new MutationObserver(reveal);
    for (let el = row.parentElement; el; el = el.parentElement) {
      observer.observe(el, { attributeFilter: ["dir"] });
    }
    // The first layout may still use a fallback font.
    const stopResize = observeResize(row, reveal);
    row.ownerDocument.fonts?.ready?.then(reveal);
    return {
      /** @param {number} next */
      update(next) {
        index = next;
        // The selected tab's heavier font weight can change its width.
        tick().then(reveal);
      },
      destroy() {
        stopResize();
        observer.disconnect();
      },
    };
  }

  /**
   * @param {CodeSnippetFile} file
   * @returns {string}
   */
  function fileId(file) {
    return file.id ?? file.title;
  }

  /**
   * @param {Array<CodeSnippetFile> | undefined} list
   * @param {string | undefined} key
   * @returns {number}
   */
  function findFileIndex(list, key) {
    if (key === undefined || !list) return 0;
    const index = list.findIndex((file) => fileId(file) === key);
    return index === -1 ? 0 : index;
  }

  /** @param {number} index */
  function selectFile(index) {
    const file = files?.[index];
    if (!file || index === activeIndex || disabled) return;
    const nextId = fileId(file);
    selectedId = nextId;
    dispatch("change", { id: nextId, item: file });
  }

  // Feedback is portalled by default; only an explicit `portalTooltip={false}`
  // opts back into Carbon's inline caret.
  $: effectivePortalTooltip =
    portalTooltip === undefined ? true : portalTooltip;

  // Caret spacing + alignment nudges for the inline variant's portalled
  // feedback. Single/multi variants delegate to CopyButton, which computes
  // its own from the same util.
  $: portalGaps = iconTooltipPortalGaps(
    effectiveTooltipPosition,
    effectiveTooltipAlignment,
  );

  const copyFeedback = createCopyFeedbackState(syncCopyFeedback);

  /** @type {"fade-in" | "fade-out" | undefined} */
  let animation;
  let feedbackOpen = false;
  let copyPending = false;
  let copyFailed = false;
  let prevExpanded = expanded;
  let exceedsThreshold = false;
  /** Whether the content's height has been measured, which then decides. */
  let measured = false;
  const TAB_INDENT = /^[ +-]*\t/m;

  let mounted = false;
  let tabSize = 8;
  let stopObserving = noop;

  /** A pending threshold change from a measurement. */
  let thresholdFrame = 0;

  /** @type {null | HTMLDivElement} */
  let containerRef = null;
  let yScrollable = false;
  let atTop = true;
  let atBottom = true;
  let showRightFade = false;

  /** @type {string | undefined} */
  let minHeight;
  /** @type {string | undefined} */
  let maxHeight;
  /** @type {"auto" | undefined} */
  let overflowY;

  function syncCopyFeedback() {
    animation = copyFeedback.animation;
    feedbackOpen = copyFeedback.feedbackOpen;
    copyPending = copyFeedback.copyPending;
    copyFailed = copyFeedback.isError;
  }

  $: feedbackText = copyFailed ? errorFeedback : feedback;

  // Escape hides the inline snippet's copy feedback, as it does
  // CopyButton's. Listens on `window` in the capture phase, so an ancestor
  // such as a Modal doesn't also see the Escape that hid it.
  /** @param {KeyboardEvent} event */
  function handleFeedbackKeydown(event) {
    if (event.key !== "Escape" || !feedbackOpen) return;
    // Escape that cancels an IME composition is not a dismissal.
    if (isImeComposition(event)) return;
    // Preventing the default keeps a native modal `<dialog>` open, since
    // closing is Escape's default action there.
    event.stopPropagation();
    event.preventDefault();
    copyFeedback.dismiss();
  }

  /** @type {null | HTMLElement} */
  let inlineCodeRef = null;

  /**
   * Text to copy: `code` when defined, otherwise the rendered slot text.
   * @returns {string}
   */
  function getCopyText() {
    if (activeCode !== undefined) {
      return lineMode && diff ? copyDiffText(activeCode, diffCopy) : activeCode;
    }
    // The inline <code> pads the slot with template spaces; trim only there.
    // Single/multi read the <pre>, where leading indentation is content.
    if (type === "inline") return inlineCodeRef?.textContent?.trim() ?? "";
    return ref?.textContent ?? "";
  }

  function copySnippet() {
    return copy(getCopyText());
  }

  function measureHeight() {
    if (!ref) return;
    // Measure the snippet's full (unclipped) content height. The <pre> is never
    // the element with a max-height, so its rendered height always reflects the
    // true content height regardless of expanded state. Comparing the measured
    // height keeps this correct across any consumer font size or line height.
    // Subtract the <pre>'s own vertical padding so only the text counts toward
    // the threshold; otherwise the decorative bottom padding inflates the height
    // and the expand button appears when only padding, not content, is clipped.
    const style = getComputedStyle(ref);
    const padding =
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom);
    const boxHeight = ref.getBoundingClientRect().height;
    // A hidden snippet has no box; keep its state. Empty content still has
    // its padding box, so it falls through and clears the expand control.
    if (boxHeight <= 0) return;
    const height = boxHeight - padding;
    const remInPixels =
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize) ||
      16;
    const collapsedMaxHeight = maxCollapsedNumberOfRows * remInPixels;
    measured = true;
    const next = canExpand && height > collapsedMaxHeight;
    cancelAnimationFrame(thresholdFrame);
    if (next === exceedsThreshold) return;
    // This runs in a ResizeObserver callback, and a new threshold resizes
    // the code container, which is observed too. The browser can't deliver
    // that resize in the same pass and reports a loop error, so apply it on
    // the next frame. The line count usually guessed right already, so this
    // only runs when the content crosses the threshold.
    thresholdFrame = requestAnimationFrame(() => {
      exceedsThreshold = next;
    });
  }

  function updateScrollState() {
    if (!containerRef) return;
    yScrollable = containerRef.scrollHeight > containerRef.clientHeight;
    atTop = containerRef.scrollTop <= 0;
    // Code stays physically left-to-right even in an RTL page.
    showRightFade =
      type === "multi" &&
      containerRef.scrollLeft + containerRef.clientWidth <
        containerRef.scrollWidth - 1;
    // `isScrollNearEnd` returns false when nothing overflows, where the
    // bottom is always reached.
    atBottom =
      !yScrollable ||
      isScrollNearEnd({
        scrollTop: containerRef.scrollTop,
        scrollHeight: containerRef.scrollHeight,
        clientHeight: containerRef.clientHeight,
        threshold: 1,
      });
  }

  $: activeFile = hasFiles ? files?.[activeIndex] : undefined;
  $: activeFileId = activeFile && fileId(activeFile);
  let prevFileId = activeFileId;

  // Another file replaces the text in the same box, which would open it
  // where the last one was scrolled to.
  $: if (activeFileId !== prevFileId) {
    prevFileId = activeFileId;
    if (containerRef) {
      containerRef.scrollTop = 0;
      containerRef.scrollLeft = 0;
    }
  }

  $: showTopFade = type === "multi" && yScrollable && !atTop;
  $: showBottomFade = type === "multi" && yScrollable && !atBottom;

  $: expandText = expanded ? showLessText : showMoreText;

  // Mirror Carbon React: the expand control is only useful when collapsed
  // content is capped and expanding can reveal more rows than that cap.
  $: canExpand =
    maxCollapsedNumberOfRows > 0 &&
    (maxExpandedNumberOfRows <= 0 ||
      maxExpandedNumberOfRows > maxCollapsedNumberOfRows);

  // Until the snippet is first measured, and in server-rendered HTML, the
  // line count decides, so the expand control is there from the start
  // instead of adding a row when the measurement lands. A trailing newline
  // renders no line. Wrapping only adds rows, so more lines than the cap
  // overflow wrapped or not; fewer may still wrap past it, which only the
  // measurement can tell.
  $: if (!measured) {
    exceedsThreshold =
      type === "multi" &&
      showMoreLess &&
      typeof activeCode === "string" &&
      canExpand &&
      activeCode.replace(/\n$/, "").split("\n").length >
        maxCollapsedNumberOfRows;
  }

  // Code that doesn't overflow shows collapsed, whatever `expanded` holds.
  // Reading the measurement here, instead of writing `false` back to
  // `expanded` from the ResizeObserver callback, leaves a bound value as the
  // consumer set it and doesn't resize the observed container inside the
  // callback, which browsers report as a ResizeObserver loop error.
  $: shownExpanded = expanded && (!showMoreLess || exceedsThreshold);

  // Multi-line min/max heights come from row-count props (1rem a row).
  // A value of `0` means no constraint for that axis (Carbon React parity).
  $: if (type === "multi") {
    if (shownExpanded) {
      minHeight =
        minExpandedNumberOfRows > 0
          ? `${minExpandedNumberOfRows}rem`
          : undefined;
      maxHeight =
        maxExpandedNumberOfRows > 0 ? `${maxExpandedNumberOfRows}rem` : "none";
    } else {
      minHeight =
        minCollapsedNumberOfRows > 0
          ? `${minCollapsedNumberOfRows}rem`
          : undefined;
      maxHeight =
        maxCollapsedNumberOfRows > 0
          ? `${maxCollapsedNumberOfRows}rem`
          : undefined;
    }
    // Without the show-more control, overflowing content must remain reachable
    // via scroll rather than hard-clipping with no affordance.
    overflowY = showMoreLess ? undefined : "auto";
  } else {
    minHeight = undefined;
    maxHeight = undefined;
    overflowY = undefined;
  }

  // Line features render one element per line, with the gutter in generated
  // content, so the elements' text is only the code.
  $: activeHighlightLines = activeFile?.highlightLines ?? highlightLines;
  $: lineMode =
    type === "multi" &&
    typeof activeCode === "string" &&
    !$$slots.default &&
    (lineNumbers || !!activeHighlightLines || diff);

  $: lines =
    lineMode && typeof activeCode === "string"
      ? buildRows(activeCode, {
          diff,
          numbers: lineNumbers,
          start: activeFile?.lineNumberStart ?? lineNumberStart,
          previousStart: previousLineNumberStart,
          highlight: activeHighlightLines,
          wrap: wrapText,
          tabSize,
        })
      : undefined;

  // A CSS reset can set another `tab-size` for the page.
  $: if (mounted && wrapText && ref && TAB_INDENT.test(activeCode ?? "")) {
    tabSize = Number.parseFloat(getComputedStyle(ref).tabSize) || 8;
  }

  $: wrapped =
    wrapText && type === "multi" && !lines && typeof activeCode === "string"
      ? cutHeads(activeCode)
      : undefined;

  $: linesText = lines
    ? /** @type {const} */ (["highlighted", "added", "removed"])
        .filter((kind) => lines.runs[kind].length > 0)
        .map((kind) => linesDescription(kind, lines.runs[kind]))
        .join(" ")
    : "";

  function onResize() {
    measureHeight();
    updateScrollState();
  }

  // Re-measure whenever the snippet resizes (font load, content change, width
  // change causing reflow, expand/collapse transition), so the expand button
  // and scroll fades only reflect real overflow. Observing queues a first
  // measurement, so it runs with every other snippet's in one batch after
  // layout instead of forcing a layout per snippet.
  $: if (mounted) {
    stopObserving();
    /** @type {Array<() => void>} */
    const stops = [];
    if (type === "multi" && ref) {
      // Observe content width even without an expand button, so a changed
      // line updates the horizontal fade when the container doesn't resize.
      if (showMoreLess) {
        // Row-count props change the overflow threshold without a resize.
        maxCollapsedNumberOfRows;
        maxExpandedNumberOfRows;
        stops.push(observeResize(ref, onResize));
      } else {
        stops.push(observeResize(ref, updateScrollState));
      }
    }
    if (type !== "multi" || !showMoreLess || !ref) {
      exceedsThreshold = false;
    }
    if (type === "multi" && containerRef) {
      // The container only changes its scroll state. The content's own
      // resize, observed above, covers the height threshold.
      stops.push(observeResize(containerRef, updateScrollState));
    } else {
      yScrollable = false;
      atTop = true;
      atBottom = true;
      showRightFade = false;
    }
    stopObserving = () => {
      for (const stop of stops) stop();
    };
  }

  $: showExpandButton = showMoreLess && type === "multi" && exceedsThreshold;

  $: if (type === "multi" && prevExpanded !== expanded) {
    const nextExpanded = expanded;
    prevExpanded = expanded;
    dispatch(nextExpanded ? "expand" : "collapse");
  }

  let disconnectModalObserver = noop;

  $: {
    const node = copyRef || ref;
    disconnectModalObserver();
    disconnectModalObserver =
      effectivePortalTooltip && node
        ? observeModalClose(node, copyFeedback.dismiss)
        : () => {};
  }

  onMount(() => {
    mounted = true;

    return () => {
      stopObserving();
      cancelAnimationFrame(thresholdFrame);
      copyFeedback.cleanup();
      disconnectModalObserver();
    };
  });

  $: ({
    position: effectiveTooltipPosition,
    alignment: effectiveTooltipAlignment,
  } = tooltipPlacement(tooltipAlign, tooltipPosition, tooltipAlignment));
</script>

{#if skeleton}
  <CodeSnippetSkeleton
    {type}
    rows={code ? code.replace(/\n$/, "").split("\n").length : undefined}
    chars={code ? code.length : undefined}
    {minCollapsedNumberOfRows}
    {maxCollapsedNumberOfRows}
    {...$$restProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  />
{:else if type === "inline"}
  {#if hideCopyButton}
    <span
      class:bx--snippet={true}
      class:bx--snippet--expand={expanded}
      class:bx--snippet--no-copy={hideCopyButton}
      class:bx--snippet--wraptext={wrapText}
      class:bx--snippet--inline={true}
      {...$$restProps}
    >
      <code {id}> <slot>{code}</slot> </code>
    </span>
  {:else}
    <button
      bind:this={copyRef}
      use:dismiss={{
        enabled: feedbackOpen,
        type: "keydown",
        handler: handleFeedbackKeydown,
        options: { capture: true },
      }}
      type="button"
      {disabled}
      aria-busy={copyPending ? "true" : undefined}
      class:bx--copy={true}
      class:bx--btn--copy={true}
      class:bx--copy-btn--animating={animation}
      class:bx--copy-btn--fade-in={animation === "fade-in"}
      class:bx--copy-btn--fade-out={animation === "fade-out"}
      class:bx--copy-btn--portal-active={effectivePortalTooltip}
      class:bx--snippet={true}
      class:bx--snippet--inline={type === "inline"}
      class:bx--snippet--expand={expanded}
      class:bx--snippet--wraptext={wrapText}
      id="{id}-button"
      {...$$restProps}
      aria-label={ariaLabel || copyLabel || DEFAULT_COPY_TEXT}
      aria-labelledby={namedByCode ? `${id}-button ${id}` : ariaLabelledBy}
      aria-describedby={joinDescribedBy(!namedByCode && id, ariaDescribedBy)}
      on:click
      on:click={async () => {
        try {
          await copyFeedback.onClick(async () => {
            await copy(getCopyText());
            dispatch("copy");
          }, feedbackTimeout);
        } catch (error) {
          dispatch("copy:error", { error });
        }
      }}
      on:animationend={copyFeedback.onAnimationEnd}
      on:mouseover
      on:mouseenter
      on:mouseleave
      on:mouseenter={(event) => dispatch("mouseenter:copy-button", event)}
      on:mouseleave={(event) => dispatch("mouseleave:copy-button", event)}
    >
      <code bind:this={inlineCodeRef} {id}> <slot>{code}</slot> </code>
      {#if !effectivePortalTooltip}
        <span
          aria-hidden="true"
          class:bx--assistive-text={true}
          class:bx--copy-btn__feedback={true}
        >
          {feedbackText}
        </span>
      {/if}
    </button>
    <!-- Always rendered (even while empty) so assistive tech registers the
         region before its text changes. -->
    <span role="status" aria-live="polite" class:bx--visually-hidden={true}
      >{feedbackOpen ? feedbackText : ""}</span
    >

    {#if effectivePortalTooltip}
      <PortalTooltip
        anchor={copyRef}
        open={feedbackOpen}
        text={feedbackText}
        {animation}
        direction={effectiveTooltipPosition}
        intrinsicAlign={effectiveTooltipAlignment}
        horizontalGapLeft={portalGaps.horizontalGapLeft}
        horizontalGapRight={portalGaps.horizontalGapRight}
        gapTop={portalGaps.gapTop}
        gapBottom={portalGaps.gapBottom}
        verticalAlignOffsetLeft={portalGaps.verticalAlignOffsetLeft}
        verticalAlignOffsetRight={portalGaps.verticalAlignOffsetRight}
        on:cover={copyFeedback.dismiss}
        on:animationend={copyFeedback.onAnimationEnd}
      />
    {/if}
  {/if}
{:else}
  <div
    class:bx--snippet={true}
    class:bx--snippet--expand={shownExpanded}
    class:bx--snippet--no-copy={hideCopyButton}
    class:bx--snippet--wraptext={wrapText}
    class:bx--snippet--lines={lineMode}
    class:bx--snippet--single={type === "single"}
    class:bx--snippet--multi={type === "multi"}
    class:bx--snippet--has-expand={showExpandButton}
    class:bx--snippet--has-header={hasHeader}
    class:bx--snippet--has-preview={hasPreview}
    class:bx--snippet--disabled={disabled}
    class:bx--snippet--full-width={fullWidth}
    {...wrapperProps}
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    {#if hasPreview}
      <!-- A disabled snippet disables the example too, since it can't
           reach the controls inside the slot. -->
      <div
        role="group"
        aria-label={hasPreviewActions ? undefined : previewLabelText}
        aria-labelledby={hasPreviewActions ? `${id}-preview-label` : undefined}
        inert={disabled || undefined}
        class:bx--snippet__preview={true}
      >
        {#if hasPreviewActions}
          <div class:bx--snippet__preview-bar={true}>
            <span
              id="{id}-preview-label"
              class:bx--snippet__preview-label={true}>{previewLabelText}</span
            >
            <div class:bx--snippet__preview-actions={true}>
              <slot name="previewActions" />
            </div>
          </div>
        {/if}
        <div class:bx--snippet__preview-content={true}>
          <slot name="preview" />
        </div>
      </div>
    {/if}
    {#if hasHeader}
      <div class:bx--snippet__header={true}>
        {#if hasFiles}
          <!-- The files are tabs, and the code container is their tab panel,
               which a read-only textbox cannot also be. -->
          <div
            bind:this={tabListRef}
            role="tablist"
            aria-label={filesDescription}
            class:bx--snippet__tabs={true}
            use:revealFileTab={activeIndex}
            use:rovingFocus={{
              selector: "[role='tab']",
              orientation: "horizontal",
              skipDisabled: true,
              focusOnMove: true,
              getActiveIndex: () => activeIndex,
              rtl: () =>
                resolveLayoutDirection($layoutDirection, tabListRef) === "rtl",
              onMove: (index, event) => {
                // Alt/Ctrl/Meta+Arrow belong to the browser.
                if (hasModifierKey(event)) return;
                event.preventDefault();
                selectFile(index);
              },
            }}
          >
            <!-- eslint-disable-next-line svelte/no-index-key -- tabs are selected by index throughout -->
            {#each files ?? [] as file, index (index)}
              <button
                type="button"
                role="tab"
                id="{id}-tab-{index}"
                aria-selected={index === activeIndex}
                aria-controls={id}
                tabindex={index === activeIndex ? 0 : -1}
                {disabled}
                dir="auto"
                class:bx--snippet__tab={true}
                class:bx--snippet__tab--selected={index === activeIndex}
                on:click={() => selectFile(index)}>{file.title}</button
              >
            {/each}
          </div>
        {:else}
          <span
            id="{id}-title"
            dir="auto"
            class:bx--snippet__title={true}
            use:titleWhenTruncated>{title}</span
          >
        {/if}
      </div>
    {/if}
    <!-- A tab panel with no focusable content takes the tab stop itself. -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      {id}
      role={hasFiles ? "tabpanel" : "textbox"}
      tabindex={disabled ? undefined : 0}
      aria-readonly={hasFiles ? undefined : "true"}
      aria-multiline={type === "multi" && !hasFiles ? "true" : undefined}
      aria-label={ariaLabel ?? (headerLabelledBy ? undefined : codeLabel)}
      aria-labelledby={ariaLabelledBy ?? headerLabelledBy}
      aria-describedby={linesText
        ? joinDescribedBy(`${id}-lines`, ariaDescribedBy)
        : ariaDescribedBy}
      class:bx--snippet-container={true}
      class:bx--snippet-container--fade-top={showTopFade}
      class:bx--snippet-container--fade-bottom={showBottomFade}
      class:bx--snippet-container--fade-right={showRightFade}
      style:width="100%"
      style:min-height={minHeight}
      style:--ccs-snippet-max-height={maxHeight}
      style:overflow-y={overflowY}
      bind:this={containerRef}
      on:scroll={updateScrollState}
    >
      {#if lines}
        <pre
          bind:this={ref}
          class:bx--code-lines={true}
          class:bx--code-lines--numbered={lineNumbers}
          class:bx--code-lines--diff={diff}
          style:--ccs-code-line-digits={lines.digits}><code
            >{#each lines.rows as row (row.position)}<span
              class:bx--code-line={true}
              class:bx--code-line--highlighted={row.highlighted}
              class:bx--code-line--added={row.change === "added"}
              class:bx--code-line--removed={row.change === "removed"}
              style:--ccs-code-line-indent={wrapText && row.indent
                ? row.indent
                : undefined}
              data-gutter={row.gutter}
              >{#if row.segments}{#each row.segments as segment (segment.start)}{#if segment.changed || segment.indent || segment.head}<span
                class:bx--code-line__change={segment.changed}
                class:bx--code-line__indent={segment.indent}
                class:bx--code-line__head={segment.head}>{segment.text}</span
              >{:else}{segment.text}{/if}{/each}{:else}{row.text}{/if}</span
            >{row.eol ? "\n" : ""}{/each}</code
          ></pre>
      {:else}
        <pre bind:this={ref}><code
            ><slot
              >{#if wrapped}{#each wrapped as segment (segment.start)}{#if segment.head}<span
                class:bx--code-line__head={true}>{segment.text}</span
              >{:else}{segment.text}{/if}{/each}{:else}{activeCode}{/if}</slot
            ></code
          ></pre>
      {/if}
    </div>
    {#if lines}
      <span class:bx--snippet__focus={true}></span>
    {/if}
    {#if linesText}
      <span id="{id}-lines" class:bx--visually-hidden={true}>{linesText}</span>
    {/if}
    {#if !hideCopyButton}
      <CopyButton
        size="md"
        bind:ref={copyRef}
        copy={copySnippet}
        {disabled}
        {feedback}
        {errorFeedback}
        {feedbackTimeout}
        {feedbackIcon}
        iconDescription={copyButtonDescription}
        portalTooltip={effectivePortalTooltip}
        tooltipPosition={effectiveTooltipPosition}
        tooltipAlignment={effectiveTooltipAlignment}
        on:click
        on:copy
        on:copy:error
        on:animationend
        on:mouseenter={(event) => dispatch("mouseenter:copy-button", event)}
        on:mouseleave={(event) => dispatch("mouseleave:copy-button", event)}
      />
    {/if}
    {#if showExpandButton}
      <Button
        kind="ghost"
        size="small"
        class="bx--snippet-btn--expand"
        aria-expanded={expanded}
        aria-controls={id}
        {disabled}
        on:click={() => {
          expanded = !expanded;
        }}
      >
        <span class:bx--snippet-btn--text={true}>{expandText}</span>
        <ChevronDown
          class="bx--icon-chevron--down bx--snippet__icon"
          aria-hidden="true"
        />
      </Button>
    {/if}
  </div>
{/if}
